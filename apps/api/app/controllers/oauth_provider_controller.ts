import type { HttpContext } from '@adonisjs/core/http'
import { errorBody, sessionFingerprint } from '#services/identity_service'
import {
  TOKEN_SECONDS,
  exchangeCode,
  hasConsent,
  isClient,
  issueCode,
  oauthClient,
  readAuthorizeRequest,
  returnToClient,
  saveConsent,
  storefrontUrl,
  userForToken,
} from '#services/oauth_provider_service'

/** The same checks as auth_middleware, for a route that must redirect instead of answering 401. */
async function sessionUser({ auth, session }: HttpContext) {
  const guard = auth.use('web')
  if (!(await guard.check())) return null
  const user = guard.getUserOrFail()
  const current = session.get('auth_password_fingerprint') === sessionFingerprint(user.password)
  return current && !user.blocked && user.status === 'active' ? user : null
}

function basicCredentials(header: string | undefined) {
  const encoded = /^Basic (.+)$/i.exec(header ?? '')?.[1]
  if (!encoded) return null
  const [id, ...rest] = Buffer.from(encoded, 'base64').toString().split(':')
  return { id, secret: rest.join(':') }
}

function noStore({ response }: HttpContext) {
  response.header('Cache-Control', 'no-store')
  response.header('Referrer-Policy', 'no-referrer')
}

const invalidLink = errorBody('invalid_request', 'This sign-in link is not valid.')

export default class OauthProviderController {
  /** Step 1: sends the browser to log in, to agree, or straight back to the client with a code. */
  async authorize(ctx: HttpContext) {
    const { request, response } = ctx
    noStore(ctx)
    const client = oauthClient()
    if (!client) return response.notFound()
    const parsed = readAuthorizeRequest(client, request.qs())
    if (!parsed) return response.badRequest(invalidLink)
    if ('redirectTo' in parsed) return response.redirect(parsed.redirectTo)
    const user = await sessionUser(ctx)
    if (!user) return response.redirect(storefrontUrl('/login', client, parsed.request))
    // Always ask which account to use, except right after a login, which already chose it.
    if (request.qs().resume !== '1' || !(await hasConsent(user, client)))
      return response.redirect(storefrontUrl('/connect', client, parsed.request))
    return response.redirect(await issueCode(user, client, parsed.request))
  }

  /** The consent page's answer. Runs behind the auth middleware and CSRF protection. */
  async decide(ctx: HttpContext) {
    const { auth, request, response } = ctx
    noStore(ctx)
    const client = oauthClient()
    if (!client) return response.notFound()
    const parsed = readAuthorizeRequest(client, request.body())
    if (!parsed || !('request' in parsed)) return response.badRequest(invalidLink)
    if (request.input('decision') !== 'allow')
      return { redirectTo: returnToClient(parsed.request, { error: 'access_denied' }) }
    const user = auth.use('web').getUserOrFail()
    await saveConsent(user, client)
    return { redirectTo: await issueCode(user, client, parsed.request) }
  }

  /** Step 2, server to server: one code for one short access token. Errors follow RFC 6749. */
  async token(ctx: HttpContext) {
    const { request, response, logger } = ctx
    noStore(ctx)
    const client = oauthClient()
    if (!client) return response.notFound()
    const body = request.body()
    const basic = basicCredentials(request.header('authorization'))
    if (!isClient(client, basic?.id ?? body.client_id, basic?.secret ?? body.client_secret)) {
      logger.warn('oauth client rejected')
      if (basic) response.header('WWW-Authenticate', 'Basic realm="oauth"')
      return response.unauthorized({ error: 'invalid_client' })
    }
    if (body.grant_type !== 'authorization_code')
      return response.badRequest({ error: 'unsupported_grant_type' })
    const { code, redirect_uri: redirectUri, code_verifier: codeVerifier } = body
    if (
      typeof code !== 'string' ||
      typeof redirectUri !== 'string' ||
      typeof codeVerifier !== 'string'
    )
      return response.badRequest({ error: 'invalid_request' })
    const result = await exchangeCode(client, { code, redirectUri, codeVerifier })
    if ('refused' in result) {
      logger.warn({ reason: result.refused }, 'oauth code rejected')
      return response.badRequest({ error: 'invalid_grant' })
    }
    return { access_token: result.token, token_type: 'Bearer', expires_in: TOKEN_SECONDS }
  }

  /** Step 3: the only thing the access token opens. Add no field without a new consent text. */
  async userinfo(ctx: HttpContext) {
    const { request, response } = ctx
    noStore(ctx)
    const token = /^Bearer ([\w-]{43})$/i.exec(request.header('authorization') ?? '')?.[1]
    const user = token && oauthClient() ? await userForToken(token) : null
    if (!user) {
      response.header('WWW-Authenticate', 'Bearer error="invalid_token"')
      return response.unauthorized({ error: 'invalid_token' })
    }
    return {
      sub: String(user.id),
      email: user.email,
      email_verified: Boolean(user.email && user.emailVerifiedAt),
      name: user.fullName,
    }
  }
}
