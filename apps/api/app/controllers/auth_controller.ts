import User from '#models/user'
import { authenticate } from '#services/login_service'
import env from '#start/env'
import {
  requestOtpValidator,
  confirmPasswordResetValidator,
  confirmSignupEmailValidator,
  requestPasswordResetValidator,
  requestSignupEmailValidator,
  signupValidator,
  usernameAvailabilityValidator,
  verifyOtpValidator,
  loginValidator,
} from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import { DateTime } from 'luxon'
import {
  consumeOtp,
  errorBody,
  issueOtp,
  requestMeta,
  OtpCooldownError,
  OTP_RESEND_COOLDOWN_SECONDS,
  sessionFingerprint,
} from '#services/identity_service'
import db from '@adonisjs/lucid/services/db'
import app from '@adonisjs/core/services/app'
import { pendingFacebook } from '#services/facebook_identity_service'
import { confirmSignupEmail, requestSignupEmail } from '#services/signup_email_service'
import { confirmPasswordReset, requestPasswordReset } from '#services/password_reset_service'
import { errors as vineErrors } from '@vinejs/vine'

const duplicateMessages = {
  username: 'This username is already taken. Try another one.',
  email: 'An account already uses this email. Sign in or reset your password instead.',
  mobile: 'An account already uses this mobile number. Sign in instead.',
}

/** Logs field and rule only (submitted values can be personal data), then rethrows. */
function logValidationFailure(logger: HttpContext['logger'], msg: string) {
  return (error: unknown): never => {
    if (error instanceof vineErrors.E_VALIDATION_ERROR) {
      const rules = (error.messages as Array<{ field: string; rule: string }>).map(
        ({ field, rule }) => `${field}:${rule}`
      )
      logger.warn({ reason: 'validation_failed', rules }, msg)
    }
    throw error
  }
}

export default class AuthController {
  async mobileVerificationDisabled({ response }: HttpContext) {
    return response.status(410).json(errorBody('otp_disabled', 'Mobile verification is temporarily disabled. Use password sign-in.'))
  }

  async usernameAvailability({ request, response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    const { username } = await request.validateUsing(usernameAvailabilityValidator, {
      data: request.qs(),
    })
    const user = await User.query()
      .whereRaw('lower(username) = ?', [username.toLowerCase()])
      .select('id')
      .first()
    return response.json({ data: { available: !user } })
  }

  async csrf({ response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    return response.status(204).send(null)
  }

  /**
   * Request OTP for Mobile Login
   */
  async requestOtp({ request, response }: HttpContext) {
    const { mobile } = await request.validateUsing(requestOtpValidator)

    // Check if user exists for login flow
    const user = await User.query().where('mobile', mobile).first()
    if (!user) {
      return response
        .status(404)
        .json({ error: 'No account found with this mobile number. Please sign up first.' })
    }

    if (user.status !== 'active' || user.blocked) {
      return response
        .status(403)
        .json(errorBody('account_unavailable', 'This account is not available'))
    }
    if (app.inProduction)
      return response
        .status(503)
        .json(errorBody('delivery_unavailable', 'Verification delivery is unavailable'))
    try {
      const challenge = await issueOtp(
        mobile,
        user.isVerified ? 'login' : 'signup',
        user.id,
        10,
        OTP_RESEND_COOLDOWN_SECONDS
      )
      return response.json({ data: { challenge: 'issued', ...challenge }, ...requestMeta(request) })
    } catch (error) {
      if (error instanceof OtpCooldownError) {
        response.header('Retry-After', String(error.retryAfterSeconds))
        return response
          .status(429)
          .json(
            errorBody(
              'otp_cooldown',
              `Please wait ${error.retryAfterSeconds} seconds before requesting another code`
            )
          )
      }
      throw error
    }
  }

  /**
   * Start Registration Flow (Signup)
   */
  async signup({ request, response, serialize, logger }: HttpContext) {
    const data = await request
      .validateUsing(signupValidator)
      .catch(logValidationFailure(logger, 'signup rejected'))

    try {
      const user = await db.transaction(async (trx) => {
        const user = await User.create(
          {
            fullName: data.fullName,
            username: data.username,
            email: data.email,
            mobile: data.mobile,
            password: data.password,
            governorate: data.governorate,
            role: 'user',
            blocked: false,
            isVerified: false,
            otpCode: null,
            status: 'active',
            locale: data.locale ?? 'en',
            theme: 'system',
            version: 1,
          },
          { client: trx }
        )
        return user
      })
      const emailVerification = await requestSignupEmail(user.id).catch((error) => {
        logger.error({ err: error, userId: user.id }, 'signup verification email failed')
        return false
      })
      if (!emailVerification)
        logger.warn({ userId: user.id, reason: 'verification_email_unavailable' }, 'signup email not sent')
      logger.info({ userId: user.id }, 'signup succeeded')
      return response.status(201).send(
        await serialize({
          user: UserTransformer.transform(user),
          emailVerification: emailVerification ? 'sent' as const : 'unavailable' as const,
          ...requestMeta(request),
        })
      )
    } catch (error) {
      const candidate = error as { code?: string; constraint?: string }
      if (
        candidate.code === '23505' &&
        /^users_(username|email|mobile)_(lower_)?unique$/.test(candidate.constraint ?? '')
      ) {
        // A concurrent signup took the value after validation passed.
        const field = candidate.constraint!.split('_')[1] as 'username' | 'email' | 'mobile'
        logger.warn({ reason: 'duplicate_on_insert', field }, 'signup rejected')
        return response
          .status(422)
          .json(
            errorBody('validation_error', 'Request validation failed', [
              { field, message: duplicateMessages[field], code: 'database.unique' },
            ])
          )
      }
      logger.error({ err: error }, 'signup failed')
      throw error
    }
  }

  async resendSignupEmail({ request, response, auth }: HttpContext) {
    const { email } = await request.validateUsing(requestSignupEmailValidator)
    const user = await User.query().where('email', email.toLowerCase()).select('id').first()
    const cooldown = user
      ? await requestSignupEmail(user.id).then(
          () => null,
          (error) => {
            if (!(error instanceof OtpCooldownError)) throw error
            return error
          }
        )
      : null
    // Only the signed-in owner learns about the cooldown; anonymous callers always get 202.
    if (cooldown && auth.user?.id === user!.id) {
      response.header('Retry-After', String(cooldown.retryAfterSeconds))
      return response
        .status(429)
        .json(errorBody('otp_cooldown', `Please wait ${cooldown.retryAfterSeconds} seconds before requesting another link`))
    }
    return response.status(202).json({ data: { accepted: true } })
  }

  async verifySignupEmail({ auth, request, response, session }: HttpContext) {
    const { user, token, password } = await request.validateUsing(confirmSignupEmailValidator)
    const ownSession =
      auth.user?.id === user &&
      session.get('auth_password_fingerprint') === sessionFingerprint(auth.user.password)
    const result = await confirmSignupEmail(user, token, ownSession || password)
    if (result === 'verified') return response.json({ data: { verified: true } })
    return response
      .status(422)
      .json(
        result === 'invalid'
          ? errorBody('invalid_email_verification', 'This verification link is invalid or expired')
          : errorBody(result, 'Enter the password of this account to confirm its email')
      )
  }

  async requestPasswordReset({ request, response, logger }: HttpContext) {
    const input = await request.validateUsing(requestPasswordResetValidator).catch((error) => {
      if (!(error instanceof vineErrors.E_VALIDATION_ERROR)) throw error
      return null
    })
    if (input) {
      // Keep account lookup, challenge creation, and delivery off the response path.
      void requestPasswordReset(input.email).catch((error) => {
        if (!(error instanceof OtpCooldownError))
          logger.warn('Password reset request could not be processed')
      })
    }
    return response.status(202).json({ data: { accepted: true } })
  }

  async confirmPasswordReset({ request, response }: HttpContext) {
    const input = await request.validateUsing(confirmPasswordResetValidator).catch((error) => {
      if (
        error instanceof vineErrors.E_VALIDATION_ERROR &&
        Array.isArray(error.messages) &&
        error.messages.some(({ field }) => ['user', 'token'].includes(field))
      ) {
        return null
      }
      throw error
    })
    if (!input || !(await confirmPasswordReset(input.user, input.token, input.password))) {
      return response
        .status(422)
        .json(errorBody('invalid_password_reset', 'This password reset link is invalid or expired'))
    }
    return response.json({ data: { passwordReset: true } })
  }

  /**
   * Verify OTP (Dual Purpose: Mobile Login OR Signup Completion)
   */
  async verifyOtp({ request, response, serialize, auth, session }: HttpContext) {
    const { mobile, otp } = await request.validateUsing(verifyOtpValidator)

    const outcome = await db.transaction(async (trx) => {
      const user = await User.query({ client: trx }).where('mobile', mobile).forUpdate().first()
      if (!user) return { kind: 'invalid' as const }
      if (user.blocked || user.status !== 'active') return { kind: 'unavailable' as const }
      let result = await consumeOtp(mobile, user.isVerified ? 'login' : 'signup', otp, trx)
      if (!result.ok && !user.isVerified)
        result = await consumeOtp(mobile, 'mobile_change', otp, trx)
      if (!result.ok) return { kind: 'invalid' as const }
      user.isVerified = true
      user.otpCode = null
      user.lastLoginAt = DateTime.now()
      user.version += 1
      await user.save()
      return { kind: 'success' as const, user }
    })
    if (outcome.kind === 'unavailable')
      return response
        .status(403)
        .json(errorBody('account_unavailable', 'This account is not available'))
    if (outcome.kind === 'invalid')
      return response
        .status(401)
        .json(errorBody('invalid_otp', 'Invalid or expired verification code'))
    const { user } = outcome
    await auth.use('web').login(user)
    session.put('auth_password_fingerprint', sessionFingerprint(user.password))
    return serialize({
      user: UserTransformer.transform(user),
      ...requestMeta(request),
      version: user.version,
    })
  }

  /**
   * Email/Mobile & Password Login
   */
  async login({ request, response, serialize, auth, session, logger }: HttpContext) {
    const { uid, password } = await request
      .validateUsing(loginValidator)
      .catch(logValidationFailure(logger, 'login rejected'))
    const result = await authenticate(uid, password)
    if ('failure' in result) {
      const { status, code, message, log } = result.failure
      logger.warn(log, 'login rejected')
      return response.status(status).json(errorBody(code, message))
    }
    const { user, uidType } = result

    user.lastLoginAt = DateTime.now()
    user.version += 1
    await user.save()
    await auth.use('web').login(user, !!request.input('remember_me'))
    session.put('auth_password_fingerprint', sessionFingerprint(user.password))
    if (await pendingFacebook(session)) session.put('facebook_link_user_id', user.id)
    logger.info({ uidType, userId: user.id }, 'login succeeded')

    return serialize({
      user: UserTransformer.transform(user),
      ...requestMeta(request),
      version: user.version,
    })
  }

  /**
   * Token Revocation
   */
  async logout({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    await auth.use('web').logout()
    session.clear()
    if (user.currentAccessToken) {
      await User.accessTokens.delete(user as any, user.currentAccessToken.identifier)
    }
    // The cookie store expires session data using the HTTP defaults, which omit the shared domain.
    if (env.get('API_SESSION_DRIVER') === 'cookie' && session.config.cookie.domain) {
      response.clearCookie(session.sessionId, session.config.cookie)
    }

    return response.json({ data: { loggedOut: true }, ...requestMeta(request) })
  }
  async me({ auth, request, response, session }: HttpContext) {
    try {
      const user = await auth.authenticateUsing(['web'])
      if (
        user.blocked ||
        user.status !== 'active' ||
        session.get('auth_password_fingerprint') !== sessionFingerprint(user.password)
      ) {
        await auth.use('web').logout()
        session.clear()
        return response
          .status(401)
          .json(errorBody('session_expired', 'Your session is no longer active'))
      }
      return response.json({
        data: {
          ...user.serialize(),
          emailVerified: Boolean(user.emailVerifiedAt),
          // serialize() drops $extras, where afterFind puts points
          points: Number(user.$extras.points ?? 0),
        },
        ...requestMeta(request),
        version: user.version,
      })
    } catch (error) {
      console.log({ error })
      throw error
    }
  }
}
