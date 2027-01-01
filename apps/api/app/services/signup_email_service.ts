import { randomBytes } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import logger from '@adonisjs/core/services/logger'
import app from '@adonisjs/core/services/app'
import hash from '@adonisjs/core/services/hash'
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
} from './identity_service.ts'
import { sendVerificationEmail } from './verification_mail_service.ts'

const expiresInMinutes = 30

export async function requestSignupEmail(userId: number) {
  const url = new URL('/verify-email', env.get('API_PUBLIC_WEB_URL') || defaultStorefrontUrl)
  if (url.protocol !== 'https:' && !app.inDev) return false

  const pending = await db.transaction(async (trx) => {
    const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
    if (!user?.email || user.emailVerifiedAt || user.blocked || user.status !== 'active')
      return null
    await reserveEmailLinkSend(trx)
    const token = randomBytes(32).toString('base64url')
    const challenge = await createOtpChallenge(
      trx,
      emailLinkTarget(user.id, user.email, token),
      'signup_email',
      user.id,
      expiresInMinutes,
      OTP_RESEND_COOLDOWN_SECONDS,
      undefined,
      token
    )
    return {
      ...challenge,
      email: user.email,
      locale: user.locale === 'ar' ? ('ar' as const) : ('en' as const),
    }
  })
  if (!pending) return false

  url.searchParams.set('confirm', '1')
  url.searchParams.set('lang', pending.locale)
  url.hash = new URLSearchParams({ user: String(userId), token: pending.code }).toString()
  try {
    await sendVerificationEmail(pending.email, {
      verification: { url: url.href },
      locale: pending.locale,
      expiresInMinutes,
    })
    return true
  } catch (err) {
    logger.warn({ err, userId }, 'Signup verification email could not be sent')
    // Keep the reservation in the send budget while invalidating its proof.
    await invalidateOtpChallenge(pending.challengeId)
    return false
  }
}

/**
 * The link alone is not enough: a stranger can sign up with someone else's email, and the owner of
 * that email would confirm the stranger's account. `proof` is true for the account's own session,
 * or else its password.
 */
export function confirmSignupEmail(
  userId: number,
  token: string,
  proof: true | string | undefined
): Promise<'verified' | 'invalid' | 'password_required' | 'wrong_password'> {
  return db.transaction(async (trx) => {
    const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
    if (!user?.email || user.blocked || user.status !== 'active' || user.emailVerifiedAt)
      return 'invalid'
    const verified = await consumeOtp(
      emailLinkTarget(user.id, user.email, token),
      'signup_email',
      token,
      trx
    )
    if (!verified.ok) return 'invalid'
    if (proof !== true && !(proof && user.password && (await hash.verify(user.password, proof)))) {
      // Keeps the link usable for the next try.
      await trx.rollback()
      return proof ? 'wrong_password' : 'password_required'
    }
    user.emailVerifiedAt = DateTime.utc()
    await user.save()
    return 'verified'
  })
}
