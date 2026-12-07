import hash from '@adonisjs/core/services/hash'
import User, { egyptMobileDigits, MOBILE_DIGITS_SQL } from '#models/user'
import ExternalIdentity from '#models/external_identity'

export type UidType = 'email' | 'mobile' | 'username'

/** Response and log fields for a rejected login; `log` never carries submitted values. */
export type LoginFailure = {
  status: 401 | 403
  code: string
  message: string
  log: Record<string, unknown>
}

const notFoundMessages: Record<UidType, string> = {
  email: 'No account uses this email. Check it or create an account.',
  mobile: 'No account uses this mobile number. Check it or create an account.',
  username: 'No account uses this username. Check it or sign in with your email.',
}

export function uidTypeOf(uid: string): UidType {
  if (uid.includes('@')) return 'email'
  return egyptMobileDigits(uid) ? 'mobile' : 'username'
}

/** Emails are stored lowercase, usernames keep display casing, and older mobiles mix formats. */
function findCandidates(uid: string) {
  const key = uid.toLowerCase()
  const digits = egyptMobileDigits(uid)
  return User.query()
    .where('email', key)
    .orWhereRaw('lower(username) = ?', [key])
    .if(digits, (query) => query.orWhereRaw(`${MOBILE_DIGITS_SQL} = ?`, [digits!]))
    .orderBy('id')
    .limit(5)
}

/** Accounts that exist but only sign in through a social provider. */
async function passwordlessFailure(candidates: User[], uidType: UidType): Promise<LoginFailure> {
  const identity = await ExternalIdentity.query()
    .whereIn('userId', candidates.map((candidate) => candidate.id))
    .first()
  const provider = identity?.provider === 'facebook' ? 'Facebook' : 'Google'
  return {
    status: 401,
    code: 'password_not_set',
    message: `This account signs in with ${provider}. Continue with ${provider}, or use "Forgot password?" to set a password.`,
    log: { reason: 'password_not_set', uidType, userId: candidates[0].id, provider: identity?.provider },
  }
}

/** No account, or only passwordless (social) accounts, behind the identifier. */
async function identifierFailure(candidates: User[], uidType: UidType): Promise<LoginFailure | null> {
  if (!candidates.length)
    return { status: 401, code: 'account_not_found', message: notFoundMessages[uidType], log: { reason: 'account_not_found', uidType } }
  if (candidates.some((candidate) => candidate.password)) return null
  return passwordlessFailure(candidates, uidType)
}

/** Older data can hold the same mobile in two formats; the password picks the account. */
async function matchPassword(candidates: User[], password: string) {
  for (const candidate of candidates) {
    if (candidate.password && (await hash.verify(candidate.password, password))) return candidate
  }
  return null
}

function unavailableReason(user: User) {
  if (user.blocked) return 'account_blocked'
  return user.status === 'active' ? null : `account_${user.status}`
}

export async function authenticate(
  uid: string,
  password: string
): Promise<{ user: User; uidType: UidType } | { failure: LoginFailure }> {
  const uidType = uidTypeOf(uid)
  const candidates = await findCandidates(uid)
  const failure = await identifierFailure(candidates, uidType)
  if (failure) return { failure }

  const user = await matchPassword(candidates, password)
  if (!user) {
    const message = 'Incorrect password. Try again or use "Forgot password?" to reset it.'
    const log = { reason: 'wrong_password', uidType, userId: candidates[0].id, matches: candidates.length }
    return { failure: { status: 401, code: 'wrong_password', message, log } }
  }

  const reason = unavailableReason(user)
  if (reason) {
    const log = { reason, uidType, userId: user.id }
    return { failure: { status: 403, code: 'account_unavailable', message: 'This account is not available', log } }
  }
  return { user, uidType }
}
