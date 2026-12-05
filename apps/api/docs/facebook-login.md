# Social sign-in configuration

Google sign-in uses Google Identity Services (the Sign in with Google button and One Tap) in the public Next.js app. The browser gets a Google ID token and posts it to `POST /api/v1/auth/oauth/google/token`. Adonis verifies it against Google's keys, issuer, audience `API_GOOGLE_CLIENT_ID` and a single-use session nonce from `GET /api/v1/auth/oauth/google/nonce`. Adonis remains the authority for Next Pull users, sessions and explicit linking.

Configuration: create a Google OAuth client of type Web application. Add every storefront origin (and `http://localhost` plus `http://localhost:3000` for local work) to Authorized JavaScript origins. No redirect URI or client secret is needed. Set `API_GOOGLE_CLIENT_ID` on the API and the same value as build-time `NEXT_PUBLIC_GOOGLE_CLIENT_ID` for the storefront. With the storefront variable empty, no Google button or One Tap is shown.

A linked identity signs in. A new identity with a Google-verified email links automatically to the account with that email when the account's email is also verified, or gets a new verified account when no account uses it. Any other new identity (account email unverified, or the account already has another Google identity) must sign in with a password and confirm linking on `/login/social`. Existing Google links keep working because the stored subject is the Google `sub`.

Facebook sign-in has no provider flow now; existing Facebook links stay in `external_identities`. The `social_auth_attempts` table is unused and may be dropped later. Existing `/login/facebook` URLs still redirect to `/login/social`.
