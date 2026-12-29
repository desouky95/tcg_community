import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import env from '#start/env'
import OauthConsent from '#models/oauth_consent'
import OauthGrant from '#models/oauth_grant'
import User from '#models/user'

export const TOKEN_SECONDS = 300
const CODE_SECONDS = 60
const defaultStorefrontUrl = 'http://localhost:3000'

const sha256 = (value: string) => createHash('sha256').update(value).digest()
const hashed = (value: string) => sha256(value).toString('hex')
const secret = () => randomBytes(32).toString('base64url')

export type OAuthClient = { id: string; secretHash: string; redirectUris: string[] }

/** The only client, Collector Disk. Null while it is not configured, which turns the feature off. */
export function oauthClient(): OAuthClient | null {
  const id = env.get('API_OAUTH_CLIENT_ID')
  const secretHash = env.get('API_OAUTH_CLIENT_SECRET_HASH')
  const redirectUris = env.get('API_OAUTH_REDIRECT_URIS')
  if (!id || !secretHash || !redirectUris) return null
  return { id, secretHash, redirectUris: redirectUris.split(',').map((uri) => uri.trim()) }
}

export function isClient(client: OAuthClient, id: unknown, clientSecret: unknown) {
  if (id !== client.id || typeof clientSecret !== 'string') return false
  const expected = Buffer.from(client.secretHash, 'hex')
  const actual = sha256(clientSecret)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

export type AuthorizeRequest = { redirectUri: string; state: string; codeChallenge: string }

export function returnToClient(
  { redirectUri, state }: { redirectUri: string; state?: string },
  result: { code: string } | { error: string }
) {
  const url = new URL(redirectUri)
  for (const [name, value] of Object.entries(result)) url.searchParams.set(name, value)
  if (state) url.searchParams.set('state', state)
  return url.toString()
}

/** Until the client and its exact address are known to be right, nothing may be redirected. */
export function readAuthorizeRequest(
  client: OAuthClient,
  input: Record<string, unknown>
): { request: AuthorizeRequest } | { redirectTo: string } | null {
  const { client_id: clientId, redirect_uri: redirectUri, code_challenge: codeChallenge } = input
  if (
    clientId !== client.id ||
    typeof redirectUri !== 'string' ||
    !client.redirectUris.includes(redirectUri)
  )
    return null
  const state =
    typeof input.state === 'string' && input.state && input.state.length <= 512
      ? input.state
      : undefined
  if (input.response_type !== 'code')
    return {
      redirectTo: returnToClient({ redirectUri, state }, { error: 'unsupported_response_type' }),
    }
  if (
    !state ||
    input.code_challenge_method !== 'S256' ||
    typeof codeChallenge !== 'string' ||
    !/^[\w-]{43}$/.test(codeChallenge)
  )
    return { redirectTo: returnToClient({ redirectUri, state }, { error: 'invalid_request' }) }
  return { request: { redirectUri, state, codeChallenge } }
}

/** Storefront address that carries the same request; only these known fields are passed on. */
export function storefrontUrl(
  path: '/connect' | '/login',
  client: OAuthClient,
  request: AuthorizeRequest
) {
  const connect = new URLSearchParams({
    response_type: 'code',
    client_id: client.id,
    redirect_uri: request.redirectUri,
    state: request.state,
    code_challenge: request.codeChallenge,
    code_challenge_method: 'S256',
  })
  const url = new URL(path, env.get('API_PUBLIC_WEB_URL') || defaultStorefrontUrl)
  if (path === '/connect') url.search = connect.toString()
  else {
    // After login the consent page sends the person back here, in case they agreed before.
    connect.set('resume', '1')
    url.search = new URLSearchParams({ returnTo: `/connect?${connect}` }).toString()
  }
  return url.toString()
}

export async function hasConsent(user: User, client: OAuthClient) {
  return Boolean(await OauthConsent.findBy({ userId: user.id, clientId: client.id }))
}

export async function saveConsent(user: User, client: OAuthClient) {
  // Lucid's firstOrCreate fails when two clicks race.
  await db
    .table('oauth_consents')
    .insert({ user_id: user.id, client_id: client.id, created_at: new Date() })
    .onConflict(['user_id', 'client_id'])
    .ignore()
}

export async function issueCode(user: User, client: OAuthClient, request: AuthorizeRequest) {
  // Used codes stay for an hour, long after their token expired, so reuse is still noticed.
  await OauthGrant.query()
    .where('created_at', '<', DateTime.utc().minus({ hours: 1 }).toJSDate())
    .delete()
  const code = secret()
  await OauthGrant.create({
    userId: user.id,
    clientId: client.id,
    redirectUri: request.redirectUri,
    codeChallenge: request.codeChallenge,
    codeHash: hashed(code),
    codeExpiresAt: DateTime.utc().plus({ seconds: CODE_SECONDS }),
  })
  return returnToClient(request, { code })
}

async function activeUser(id: number, client?: TransactionClientContract) {
  const user = await User.find(id, { client })
  return user && !user.blocked && user.status === 'active' ? user : null
}

/** Returns an access token, or why the code was refused. A refused code can never be tried again. */
export async function exchangeCode(
  client: OAuthClient,
  input: { code: string; redirectUri: string; codeVerifier: string }
): Promise<{ token: string } | { refused: string }> {
  return db.transaction(async (trx) => {
    const grant = await OauthGrant.query({ client: trx })
      .where('code_hash', hashed(input.code))
      .forUpdate()
      .first()
    if (!grant) return { refused: 'unknown_code' }
    if (grant.codeUsedAt) {
      grant.tokenHash = null
      await grant.save()
      return { refused: 'reused_code' }
    }
    grant.codeUsedAt = DateTime.utc()
    const refused = await refusal(client, grant, input, trx)
    const token = secret()
    if (!refused) {
      grant.tokenHash = hashed(token)
      grant.tokenExpiresAt = DateTime.utc().plus({ seconds: TOKEN_SECONDS })
    }
    await grant.save()
    return refused ? { refused } : { token }
  })
}

async function refusal(
  client: OAuthClient,
  grant: OauthGrant,
  input: { redirectUri: string; codeVerifier: string },
  trx: TransactionClientContract
) {
  if (grant.codeExpiresAt <= DateTime.utc()) return 'expired_code'
  if (grant.clientId !== client.id || grant.redirectUri !== input.redirectUri)
    return 'wrong_redirect'
  if (
    !/^[\w.~-]{43,128}$/.test(input.codeVerifier) ||
    sha256(input.codeVerifier).toString('base64url') !== grant.codeChallenge
  )
    return 'wrong_verifier'
  // On the transaction's own connection: a second one could wait forever behind parallel calls.
  return (await activeUser(grant.userId, trx)) ? null : 'account_unavailable'
}

export async function userForToken(token: string) {
  const grant = await OauthGrant.query()
    .where('token_hash', hashed(token))
    .where('token_expires_at', '>', new Date())
    .first()
  return grant ? activeUser(grant.userId) : null
}
