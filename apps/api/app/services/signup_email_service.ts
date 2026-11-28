import { createHash, randomBytes } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import logger from '@adonisjs/core/services/logger'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'
import { defaultStorefrontUrl } from '@tcg/emails'
import User from '#models/user'
import env from '#start/env'
import { consumeOtp, createOtpChallenge, OtpCooldownError, OTP_RESEND_COOLDOWN_SECONDS } from './identity_service.ts'
import { sendVerificationEmail } from './verification_mail_service.ts'

const expiresInMinutes = 30

function target(userId: number, email: string, token: string) {
  return createHash('sha256').update(`${userId}:${email}:${token}`).digest('base64url').slice(0, 20)
}

export async function requestSignupEmail(userId: number) {
  const url = new URL('/verify-email', env.get('API_PUBLIC_WEB_URL') || defaultStorefrontUrl)
  if (url.protocol !== 'https:' && !app.inDev) return false

  const pending = await db.transaction(async (trx) => {
    const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
    if (!user?.email || user.emailVerifiedAt || user.blocked || user.status !== 'active') return null
    await trx.rawQuery("select pg_advisory_xact_lock(hashtextextended('signup-email-send-budget', 0))")
    const recent = await trx.from('otp_challenges').where('purpose', 'signup_email')
      .where('created_at', '>', DateTime.utc().minus({ minutes: 1 }).toJSDate()).select('id').limit(30)
    if (recent.length >= 30) throw new OtpCooldownError(60)
    const token = randomBytes(32).toString('base64url')
    const challenge = await createOtpChallenge(trx, target(user.id, user.email, token), 'signup_email',
      user.id, expiresInMinutes, OTP_RESEND_COOLDOWN_SECONDS, undefined, token)
    return { ...challenge, email: user.email, locale: user.locale === 'ar' ? 'ar' as const : 'en' as const }
  })
  if (!pending) return false

  url.searchParams.set('confirm', '1')
  url.searchParams.set('lang', pending.locale)
  url.hash = new URLSearchParams({ user: String(userId), token: pending.code }).toString()
  try {
    await sendVerificationEmail(pending.email, { verification: { url: url.href }, locale: pending.locale, expiresInMinutes })
    return true
  } catch {
    logger.warn('Signup verification email could not be sent')
    // Keep the reservation in the send budget while invalidating its proof.
    const now = DateTime.utc().toJSDate()
    await db.from('otp_challenges').where('id', pending.challengeId).whereNull('consumed_at')
      .update({ consumed_at: now, updated_at: now })
    return false
  }
}

export function confirmSignupEmail(userId: number, token: string) {
  return db.transaction(async (trx) => {
    const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
    if (!user?.email || user.blocked || user.status !== 'active' || user.emailVerifiedAt) return false
    const verified = await consumeOtp(target(user.id, user.email, token), 'signup_email', token, trx)
    if (!verified.ok) return false
    user.emailVerifiedAt = DateTime.utc()
    await user.save()
    return true
  })
}
