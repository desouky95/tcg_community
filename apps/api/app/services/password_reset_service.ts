import { randomBytes } from 'node:crypto'
import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { defaultStorefrontUrl } from '@tcg/emails'
import User from '#models/user'
import env from '#start/env'
import {
  consumeOtp,
  createOtpChallenge,
  emailLinkTarget,
  invalidateOtpChallenge,
  OTP_RESEND_COOLDOWN_SECONDS,
  reserveEmailLinkSend,
} from '#services/identity_service'
import { sendPasswordResetEmail } from '#services/verification_mail_service'

export async function requestPasswordReset(email: string) {
  const url = new URL('/reset-password', env.get('API_PUBLIC_WEB_URL') || defaultStorefrontUrl)
  if (url.protocol !== 'https:' && !app.inDev) return

  const pending = await db.transaction(async (trx) => {
    const user = await User.query({ client: trx })
      .whereRaw('lower(email) = lower(?)', [email])
      .where('status', 'active')
      .where('blocked', false)
      .orderBy('id')
      .forUpdate()
      .first()
    if (!user?.email) return null

    await reserveEmailLinkSend(trx)
    const token = randomBytes(32).toString('base64url')
    const challenge = await createOtpChallenge(
      trx,
      emailLinkTarget(user.id, user.email, token),
      'password_reset',
      user.id,
      30,
      OTP_RESEND_COOLDOWN_SECONDS,
      undefined,
      token
    )
    const locale = user.locale === 'ar' ? ('ar' as const) : ('en' as const)
    return { ...challenge, userId: user.id, email: user.email, locale }
  })
  if (!pending) return

  url.searchParams.set('lang', pending.locale)
  url.hash = new URLSearchParams({ user: String(pending.userId), token: pending.code }).toString()
  try {
    await sendPasswordResetEmail(pending.email, { resetUrl: url.href, locale: pending.locale })
  } catch {
    logger.warn('Password reset email could not be sent')
    await invalidateOtpChallenge(pending.challengeId)
  }
}

export function confirmPasswordReset(userId: number, token: string, password: string) {
  return db.transaction(async (trx) => {
    const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
    if (!user?.email || user.blocked || user.status !== 'active') return false
    const proof = await consumeOtp(
      emailLinkTarget(user.id, user.email, token),
      'password_reset',
      token,
      trx
    )
    if (!proof.ok) return false

    user.password = password
    user.emailVerifiedAt = DateTime.now()
    user.version += 1
    await user.save()
    await trx.from('auth_access_tokens').where('tokenable_id', user.id).delete()
    // A stranger may have linked their own Google here before. The owner links again by signing in.
    await trx.from('external_identities').where('user_id', user.id).delete()
    return true
  })
}
