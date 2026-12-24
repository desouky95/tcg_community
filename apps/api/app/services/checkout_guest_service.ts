import { randomBytes } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import CheckoutGuest from '#models/checkout_guest'
import User, { egyptMobileDigits, MOBILE_DIGITS_SQL } from '#models/user'
import { EGYPT_GOVERNORATES } from '#validators/user'
import env from '#start/env'

type Contact = { email: string; cart_id: string }
export type GuestOrder = { id: string; first_name: string; last_name: string; phone: string; province: string }

function medusaConfig() {
  const url = env.get('API_MEDUSA_INTERNAL_URL')?.replace(/\/$/, '')
  const serviceKey = env.get('API_MEDUSA_SERVICE_KEY')?.release()
  const publishableKey = env.get('API_MEDUSA_PUBLISHABLE_KEY')?.release()
  if (!url || !serviceKey || !publishableKey) throw new Error('Commerce is unavailable')
  return { url, serviceKey, publishableKey }
}

function medusaPost(path: string, body: Record<string, unknown>) {
  const { url, serviceKey, publishableKey } = medusaConfig()
  return fetch(`${url}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-next-pull-service-key': serviceKey,
      'x-publishable-api-key': publishableKey,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  })
}

/**
 * Links an open guest cart to the checkout guest for this email. The email is not verified,
 * so the guest identity grants no account access and never attaches orders to an account.
 */
export async function linkCheckoutGuest({ email, cart_id: cartId }: Contact) {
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

  const guest = await db.transaction(async (trx) => {
    await trx.rawQuery('select pg_advisory_xact_lock(hashtextextended(?, 0))', [`checkout-email:${email}`])
    return CheckoutGuest.firstOrCreate({ email }, {}, { client: trx })
  })

  const link = await medusaPost('/store/community/customer-link', {
    guest: true, external_id: String(guest.id), email, cart_id: cartId,
  })
  if (link.status === 409) return false
  if (!link.ok) throw new Error('Guest customer link failed')
  const payload = (await link.json()) as { customer?: { id?: unknown } }
  const customerId = payload.customer?.id
  if (typeof customerId !== 'string' || !customerId) throw new Error('Invalid customer link')
  if (guest.medusaCustomerId !== customerId)
    await CheckoutGuest.query().where('id', guest.id).update({ medusaCustomerId: customerId })
  return true
}

/** Contact fields an existing account already uses, for a guest who wants an account. */
export async function accountConflicts(email?: string, phone?: string) {
  // Same normalization as the account created after the order.
  const mobile = phone?.replace(/[\s()-]/g, '')
  const digits = mobile ? egyptMobileDigits(mobile) : null
  const [byEmail, byMobile] = await Promise.all([
    email ? User.query().where('email', email.trim().toLowerCase()).select('id').first() : null,
    mobile
      ? (digits
          ? User.query().whereRaw(`${MOBILE_DIGITS_SQL} = ?`, [digits])
          : User.query().where('mobile', mobile)
        )
          .select('id')
          .first()
      : null,
  ])
  return [
    ...(byEmail ? [{ field: 'email', message: 'An account already uses this email. Sign in instead.', code: 'unique' }] : []),
    ...(byMobile ? [{ field: 'phone', message: 'An account already uses this phone number.', code: 'unique' }] : []),
  ]
}

/** The recent guest order placed from this cart, or null when it cannot be claimed. */
export async function guestOrder({ email, cart_id: cartId }: Contact) {
  const response = await medusaPost('/store/community/order-claim', { cart_id: cartId, email })
  if (response.status === 404 || response.status === 409) return null
  if (!response.ok) throw new Error('Order lookup failed')
  const { order } = (await response.json()) as { order: GuestOrder }
  return order
}

/** Moves only the claimed guest order to the account customer. Safe to retry. */
export async function moveGuestOrder({ email, cart_id: cartId }: Contact, customerId: string) {
  const response = await medusaPost('/store/community/order-claim', { cart_id: cartId, email, customer_id: customerId })
  if (!response.ok) throw new Error('Order move failed')
}

/** Order tracking bridge: lookup returns { order_id, token }, view returns { order }; null when not found. */
export async function trackOrder(body: Record<string, unknown>) {
  const response = await medusaPost('/store/community/order-track', body)
  if (response.status === 404 || response.status === 400) return null
  if (!response.ok) throw new Error('Order tracking failed')
  return (await response.json()) as Record<string, unknown>
}

export function usernameFrom(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20)
  return `${base.length >= 3 ? base : 'collector'}_${randomBytes(4).toString('hex')}`
}

/** Unverified account for a guest order: temporary username, details from the order. */
export async function createGuestAccount(
  email: string,
  order: GuestOrder,
  input: { mobile: string | null; password: string }
) {
  let mobile = input.mobile
  const fullName = [order.first_name, order.last_name].map((part) => part.trim()).filter(Boolean).join(' ')
  const governorate = EGYPT_GOVERNORATES.find((name) => name.toLowerCase() === order.province.trim().toLowerCase())
  for (let attempt = 0; ; attempt++) {
    try {
      return await User.create({
        fullName: fullName || email.split('@')[0],
        username: usernameFrom(fullName),
        email,
        mobile,
        password: input.password,
        governorate: governorate ?? null,
        role: 'user',
        blocked: false,
        isVerified: false,
        otpCode: null,
        status: 'active',
        locale: 'en',
        theme: 'system',
        version: 1,
      })
    } catch (error) {
      const constraint = (error as { constraint?: string }).constraint
      if (attempt >= 2) throw error
      // Phone taken since validation: keep the account, drop the phone.
      if (constraint === 'users_mobile_unique') mobile = null
      // Regenerate only on a rare temporary-username collision.
      else if (constraint !== 'users_username_unique') throw error
    }
  }
}
