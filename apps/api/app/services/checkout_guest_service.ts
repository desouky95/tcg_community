import { createHash } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import CheckoutGuest from '#models/checkout_guest'
import env from '#start/env'
import { consumeOtp, createOtpChallenge, OtpCooldownError, OTP_RESEND_COOLDOWN_SECONDS } from './identity_service.ts'
import { sendVerificationEmail } from './verification_mail_service.ts'

type Contact = { email: string; cart_id: string }

const OTP_SENDS_PER_MINUTE = 30

function medusaConfig() {
  const url = env.get('API_MEDUSA_INTERNAL_URL')?.replace(/\/$/, '')
  const serviceKey = env.get('API_MEDUSA_SERVICE_KEY')?.release()
  const publishableKey = env.get('API_MEDUSA_PUBLISHABLE_KEY')?.release()
  if (!url || !serviceKey || !publishableKey) throw new Error('Commerce is unavailable')
  return { url, serviceKey, publishableKey }
}

function otpTarget(email: string) {
  // The shared OTP table indexes its target in a 20-character legacy mobile column.
  return createHash('sha256').update(email).digest('base64url').slice(0, 20)
}

async function lockContact(trx: TransactionClientContract, email: string, cartId: string) {
  await trx.rawQuery('select pg_advisory_xact_lock(hashtextextended(?, 0))', [`checkout-cart:${cartId}`])
  await trx.rawQuery('select pg_advisory_xact_lock(hashtextextended(?, 0))', [`checkout-email:${email}`])
}

export async function sendCheckoutCode({ email, cart_id: cartId }: Contact) {
  const { url, publishableKey } = medusaConfig()
  const response = await fetch(`${url}/store/carts/${cartId}?fields=id,completed_at,*customer,*items`, {
    headers: { 'x-publishable-api-key': publishableKey },
    signal: AbortSignal.timeout(10000),
  })
  if (response.status === 404) return false
  if (!response.ok) throw new Error('Cart lookup failed')
  const { cart } = (await response.json()) as {
    cart?: { completed_at?: string | null; items?: unknown[]; customer?: { has_account?: boolean } | null }
  }
  if (!cart?.items?.length || cart.completed_at || (cart.customer && cart.customer.has_account !== false))
    return false

  const { code, challengeId } = await db.transaction(async (trx) => {
    await lockContact(trx, email, cartId)
    await trx.rawQuery("select pg_advisory_xact_lock(hashtextextended('checkout-otp-send-budget', 0))")
    const recentSends = await trx.from('otp_challenges')
      .where('purpose', 'guest_checkout')
      .where('created_at', '>', DateTime.utc().minus({ minutes: 1 }).toJSDate())
      .select('id')
      .limit(OTP_SENDS_PER_MINUTE)
    if (recentSends.length >= OTP_SENDS_PER_MINUTE) throw new OtpCooldownError(60)

    return createOtpChallenge(
      trx, otpTarget(email), 'guest_checkout', undefined, 10, OTP_RESEND_COOLDOWN_SECONDS, cartId
    )
  })

  try {
    await sendVerificationEmail(email, { verification: { code }, expiresInMinutes: 10 })
  } catch (error) {
    // Keep the send reservation so provider failures still count toward the budget.
    const now = DateTime.utc().toJSDate()
    await db.from('otp_challenges').where('id', challengeId).whereNull('consumed_at')
      .update({ consumed_at: now, updated_at: now })
    throw error
  }
  return true
}

export async function verifyCheckoutCode({ email, cart_id: cartId, code }: Contact & { code: string }) {
  const { url, serviceKey, publishableKey } = medusaConfig()
  const guestId = await db.transaction(async (trx) => {
    await lockContact(trx, email, cartId)
    const result = await consumeOtp(otpTarget(email), 'guest_checkout', code, trx, cartId)
    if (!result.ok) return null
    if (result.checkoutGuestId !== null) return result.checkoutGuestId

    const guest = await CheckoutGuest.firstOrCreate({ email }, {}, { client: trx })
    await trx.from('otp_challenges').where('id', result.challengeId)
      .update({ checkout_guest_id: guest.id })
    return guest.id
  })
  if (guestId === null) return false

  const response = await fetch(`${url}/store/community/customer-link`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-next-pull-service-key': serviceKey,
      'x-publishable-api-key': publishableKey,
    },
    body: JSON.stringify({ guest: true, external_id: String(guestId), email, cart_id: cartId }),
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('Guest customer link failed')
  const payload = (await response.json()) as { customer?: { id?: unknown } }
  const customerId = payload.customer?.id
  if (typeof customerId !== 'string' || !customerId) throw new Error('Invalid customer link')
  await CheckoutGuest.query().where('id', guestId).update({ medusaCustomerId: customerId })
  return true
}
