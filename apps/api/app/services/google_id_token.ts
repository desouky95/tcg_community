import { createRemoteJWKSet, jwtVerify } from 'jose'

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))

/** Verifies a Google Identity Services ID token (One Tap / native) for our client and nonce. */
export async function verifyGoogleIdToken(
  credential: string,
  clientId: string | undefined,
  nonce: unknown
) {
  if (!clientId || typeof nonce !== 'string' || !nonce) return null
  try {
    const { payload } = await jwtVerify(credential, googleKeys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: clientId,
      algorithms: ['RS256'],
    })
    if (payload.nonce !== nonce || typeof payload.sub !== 'string' || !payload.sub) return null
    return {
      subject: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      emailVerified: payload.email_verified === true,
      name: typeof payload.name === 'string' ? payload.name.slice(0, 120) : null,
    }
  } catch {
    return null
  }
}
