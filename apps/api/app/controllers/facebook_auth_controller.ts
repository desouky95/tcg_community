import { createHash, randomBytes } from 'node:crypto'
import type { HttpContext } from '@adonisjs/core/http'
import PendingExternalIdentity from '#models/pending_external_identity'
import ExternalIdentity from '#models/external_identity'
import env from '#start/env'
import User from '#models/user'
import hash from '@adonisjs/core/services/hash'
import app from '@adonisjs/core/services/app'
import { googleTokenValidator, signupValidator, verifyOtpValidator } from '#validators/user'
import { verifyGoogleIdToken } from '#services/google_id_token'
import { DateTime } from 'luxon'
import {
  sessionFingerprint,
  deliverMockOtp,
  ensureOtpDeliveryAvailable,
} from '#services/identity_service'
import {
  facebookBinding,
  pendingFacebook,
  safeFacebookReturn,
  startSocialSignup,
  verifySocialSignup,
  linkSocialIdentity,
  createSocialUser,
  type SocialProvider,
} from '#services/facebook_identity_service'

const configuredOrigin = (value: string | undefined, developmentDefault: string) => {
  if (!value && app.inProduction)
    throw new Error('Social sign-in application origins are not configured')
  return new URL(value || developmentDefault).origin
}
const publicUrl = () => configuredOrigin(env.get('API_PUBLIC_WEB_URL'), 'http://localhost:3000')
const appUrl = () => configuredOrigin(env.get('API_COLLECTOR_APP_URL'), 'http://localhost:5173')
const getProvider = (ctx: HttpContext): SocialProvider | null =>
  ctx.params.provider === 'facebook' || ctx.params.provider === 'google'
    ? ctx.params.provider
    : null

type SocialProfile = {
  subject: string
  email: string | null
  emailVerified: boolean
  name: string | null
}
type SocialTarget = { destination: string; returnTo: string }
const destinationUrl = (target: SocialTarget) =>
  new URL(target.returnTo, target.destination === 'collector' ? appUrl() : publicUrl()).toString()

/**
 * Signs in a linked identity; with a provider-verified email, links to the account whose email is
 * also verified or creates one when unused; otherwise stores a pending password-confirmed link.
 */
async function completeSocial(
  { auth, session }: HttpContext,
  provider: SocialProvider,
  profile: SocialProfile,
  target: SocialTarget,
  bindingHash: string
) {
  const signIn = async (user: User) => {
    await auth.use('web').login(user)
    session.put('auth_password_fingerprint', sessionFingerprint(user.password))
    session.forget('facebook_pending_nonce')
    return 'signed_in' as const
  }
  const signInExisting = async (user: User | null) => {
    // Same gate as password login: mobile verification is suspended, so isVerified is not required.
    if (!user || user.blocked || user.status !== 'active') return 'unavailable' as const
    user.lastLoginAt = DateTime.now()
    user.version += 1
    await user.save()
    return signIn(user)
  }
  const identity = await ExternalIdentity.query()
    .where('provider', provider)
    .where('provider_subject', profile.subject)
    .first()
  if (identity) return signInExisting(await User.find(identity.userId))
  if (profile.emailVerified && profile.email) {
    // Auto-link only when both sides proved the email; an unverified account email could be squatted.
    const owner = await User.query()
      .whereRaw('lower(email) = ?', [profile.email.toLowerCase()])
      .whereNotNull('email_verified_at')
      .first()
    if (!owner) {
      const created = await createSocialUser(provider, profile.subject, profile.email, profile.name)
      if (created) return signIn(created)
    } else if (owner.blocked || owner.status !== 'active') {
      return 'unavailable' as const
    } else {
      try {
        await ExternalIdentity.create({
          provider,
          providerSubject: profile.subject,
          userId: owner.id,
        })
        return signInExisting(owner)
      } catch (error) {
        // Owner already has another identity for this provider (or a race): use the manual link flow.
        if ((error as { code?: string }).code !== '23505') throw error
      }
    }
  }
  await PendingExternalIdentity.query().where('expires_at', '<=', new Date()).delete()
  await PendingExternalIdentity.create({
    bindingHash,
    provider,
    providerSubject: profile.subject,
    email: profile.email,
    returnTo: target.returnTo,
    expiresAt: DateTime.utc().plus({ minutes: 20 }),
  })
  return 'link_required' as const
}

export default class FacebookAuthController {
  /** Session-bound single-use nonce for Google Identity Services (button and One Tap). */
  async googleNonce({ auth, session, response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    // Signed-in visitors get no nonce, so the storefront skips One Tap without a separate /me call.
    if (await auth.use('web').check()) return { nonce: null }
    const nonce = randomBytes(32).toString('hex')
    session.put('google_token_nonce', nonce)
    return { nonce }
  }

  /** Google ID token (button or One Tap): signs in, creates, or starts linking. */
  async googleToken(ctx: HttpContext) {
    const { request, response, session } = ctx
    const { credential, destination, returnTo } = await request.validateUsing(googleTokenValidator)
    const nonce = session.pull('google_token_nonce')
    const profile = await verifyGoogleIdToken(credential, env.get('API_GOOGLE_CLIENT_ID'), nonce)
    if (!profile)
      return response.unauthorized({ error: 'Google sign-in failed. Please try again.' })
    const attempt = {
      destination: destination === 'collector' ? 'collector' : 'public',
      returnTo: safeFacebookReturn(returnTo || (destination === 'collector' ? '/dashboard' : '/')),
    }
    session.put('social_destination', attempt.destination)
    // Binds a possible pending link to this browser session.
    const binding = randomBytes(32).toString('hex')
    session.put('facebook_pending_nonce', binding)
    const result = await completeSocial(
      ctx,
      'google',
      profile,
      attempt,
      createHash('sha256').update(binding).digest('hex')
    )
    if (result === 'unavailable')
      return response.forbidden({ error: 'This account is not available.' })
    if (result === 'link_required') return { status: 'link_required' }
    return { status: 'signed_in', redirectTo: destinationUrl(attempt) }
  }

  async pending(ctx: HttpContext) {
    const { session, response } = ctx
    const provider = getProvider(ctx)
    if (!provider) return response.notFound()
    const pending = await pendingFacebook(session, provider)
    if (!pending)
      return response.status(410).json({ error: 'Social sign-in expired. Please start again.' })
    return response.json({
      email: pending.email,
      returnTo: pending.returnTo,
      destination: session.get('social_destination') === 'collector' ? 'collector' : 'public',
      signupStarted: Boolean(pending.signupData),
      mobile: pending.signupMobile,
    })
  }

  async signup(ctx: HttpContext) {
    const { request, response, session } = ctx
    const provider = getProvider(ctx)
    if (!provider) return response.notFound()
    const pending = await pendingFacebook(session, provider)
    if (!pending || pending.signupData)
      return response
        .status(410)
        .json({ error: 'Social sign-in expired or signup already started.' })
    const data = await request.validateUsing(signupValidator)
    ensureOtpDeliveryAvailable()
    const passwordHash = await hash.make(data.password)
    const binding = facebookBinding(session)
    if (!binding) return response.status(410).json({ error: 'Social sign-in expired.' })
    const challenge = await startSocialSignup(binding, provider, data.mobile, {
      fullName: data.fullName,
      username: data.username,
      email: data.email,
      governorate: data.governorate,
      passwordHash,
    })
    if (!challenge) return response.status(410).json({ error: 'Social sign-in expired.' })
    deliverMockOtp(
      data.mobile,
      provider === 'facebook' ? 'facebook_signup' : 'google_signup',
      challenge.code
    )
    return response
      .status(202)
      .json({ challenge: 'issued', expiresInSeconds: challenge.expiresInSeconds })
  }

  async verify(ctx: HttpContext) {
    const { request, response, session, auth } = ctx
    const provider = getProvider(ctx)
    if (!provider) return response.notFound()
    const { mobile, otp } = await request.validateUsing(verifyOtpValidator)
    const binding = facebookBinding(session)
    if (!binding) return response.status(410).json({ error: 'Social sign-in expired.' })
    try {
      const result = await verifySocialSignup(binding, provider, mobile, otp)
      if (result.kind === 'expired')
        return response.status(410).json({ error: 'Social sign-in expired. Please start again.' })
      if (result.kind === 'conflict')
        return response.status(409).json({ error: 'This social identity is already linked.' })
      if (result.kind === 'invalid')
        return response.status(401).json({ error: 'Invalid or expired verification code.' })
      const user = await User.findOrFail(result.id)
      await auth.use('web').login(user)
      session.put('auth_password_fingerprint', sessionFingerprint(user.password))
      session.forget('facebook_pending_nonce')
      return response.json({ verified: true })
    } catch (error) {
      if ((error as { code?: string }).code === '23505')
        return response
          .status(409)
          .json({ error: 'An account or social identity is already using these details.' })
      throw error
    }
  }

  async link(ctx: HttpContext) {
    const { auth, session, response } = ctx
    const provider = getProvider(ctx)
    if (!provider) return response.notFound()
    const user = await auth.use('web').authenticate()
    if (
      user.blocked ||
      user.status !== 'active' ||
      session.get('auth_password_fingerprint') !== sessionFingerprint(user.password)
    ) {
      return response.status(403).json({ error: 'This account is not available.' })
    }
    if (session.get('facebook_link_user_id') !== user.id)
      return response.status(403).json({ error: 'Sign in with your password before linking.' })
    const binding = facebookBinding(session)
    if (!binding)
      return response.status(410).json({ error: 'Social sign-in expired. Please start again.' })
    try {
      const result = await linkSocialIdentity(binding, provider, user.id)
      if (result === null)
        return response.status(410).json({ error: 'Social sign-in expired. Please start again.' })
      session.forget('facebook_pending_nonce')
      session.forget('facebook_link_user_id')
      return response.json({ returnTo: result })
    } catch (error) {
      if ((error as { code?: string }).code === '23505')
        return response
          .status(409)
          .json({ error: 'This social identity or account is already linked.' })
      throw error
    }
  }
}
