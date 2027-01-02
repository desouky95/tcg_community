# 015 — Continue with Next Pull (OAuth provider)

| Field | Value |
|---|---|
| Status | built and tried locally; needs an independent security review and the user's approval |
| Owner | Atlas (Claude), standing in for Forge |
| Worktree | `tcg_community-oauth` |
| Branch | `feat/oauth-provider`, from `origin/main` at 9540427 |
| Complexity | critical: sign-in of a live shop |
| Workflow | Atlas spec -> build -> independent security review -> user approves the release |
| Source | [Task 013](013-collector-disk-standalone-repos.md), phase 4, and part A of task 013 in the `collector-disk` repository |

## Objective

A person with a Next Pull account can sign in to Collector Disk with it. Next Pull shares only their id, email and name, after they agree.

## Requirements

1. `GET /api/v1/oauth/authorize`: authorization code flow for one client. Requires `state` and PKCE `S256`. Uses the storefront session, or its login page first, then returns to the request.
2. A consent page on the storefront, in English and Arabic, with Continue and Cancel. Consent is remembered for each account. The page still shows every time someone is already signed in, so they see which account is used. Only a login on the way skips it, once they have agreed before. "Use another account" signs out of the shop, which also empties the cart, and opens the login page.
3. `POST /api/v1/oauth/token`: checks the client, code, exact redirect address and PKCE verifier. A code works once, for 60 seconds, and is stored hashed. Using a code twice cancels the access it gave.
4. `GET /api/v1/oauth/userinfo`: returns `sub`, `email`, `email_verified` and `name`, and nothing else. `sub` is the user id as text.
5. The access token lasts 5 minutes and works only on `userinfo`. There is no refresh token.
6. The client is set by environment variables. Without them, the routes answer 404.
7. Blocked and inactive accounts are refused at every step.
8. The routes are rate limited. Codes, tokens and secrets are never logged.
9. Storefront sign-in, checkout and guest accounts do not change.

## Threat review

| Threat | Answer |
|---|---|
| A stolen code | It needs the client secret and the PKCE verifier, expires in 60 seconds and is stored as a SHA-256 hash. Any failed exchange also uses it up. |
| A code used twice | The second use is refused and cancels the token from the first. The row is locked during the exchange, so two calls at once cannot both succeed. |
| Open redirect | The redirect address must equal a listed one exactly. A wrong client or address gets a 400 and is never redirected. The login return path is a fixed storefront path. |
| Forged `state` or sign-in to the wrong account | `state` is required and returned unchanged. The client ties it to the browser. PKCE `plain` is refused. |
| Skipping consent | Only the signed-in person can agree, through a POST with the CSRF token. A GET never records consent. The page cannot be framed. |
| Token used on other routes | Tokens are in their own table, not `auth_access_tokens`. `silent_auth_middleware` tries the `api` guard on every route, so a token in the shared table would have signed in there. |
| Leaks in logs | No code logs request bodies, codes, tokens or addresses with a query. The storefront logs only the path, and PostHog removes queries and masks text. Responses that carry a code or token are `no-store`, and the redirect sends no referrer. |
| Blocked, deactivated or deleted accounts | Checked when the code is issued, when it is exchanged and at `userinfo`. Deleting an account removes its consents, codes and tokens. |
| An old session after a password change | The password fingerprint is checked, as in `auth_middleware`. |
| Unconfirmed emails | `email_verified` is honest. The client must not trust an unconfirmed email. |
| Guessing | Codes and tokens are 256 random bits. The client secret is compared in constant time. Limits are a second layer. |
| A leaked environment | It holds only the hash of the client secret. |

Accepted risks:

- **A shared computer.** With a session open, Continue with Next Pull needs one click on the consent page and no password. The page shows which account is used and offers another. `resume=1` in the address skips the page for someone who agreed before; it gives a code only to the listed client, so it is a convenience and not a protection.
- **Rate limits behind Cloudflare.** `request.ip()` stops at the Cloudflare edge, so one address can stand for many people. The limits by address are high for that reason.

## Library choice

No OAuth library. There is one fixed client, one grant and no refresh token.

- `oidc-provider` 9 is a whole Koa application with its own sessions, keys and discovery.
- `@jmondi/oauth2-server` 5 works without a framework, but issues signed JWT tokens and needs stores for clients, scopes, codes and tokens. A JWT cannot be cancelled before it expires without a lookup, and requirement 3 needs that.

If a second client or refresh tokens are ever needed, choose a library then.

## Out of scope

- Collector Disk's side (part B), more clients, refresh tokens, and a page to withdraw consent.

## Settings Collector Disk needs

| What | Value |
|---|---|
| Authorize | `https://<Next Pull API>/api/v1/oauth/authorize` |
| Token | `https://<Next Pull API>/api/v1/oauth/token` |
| User info | `https://<Next Pull API>/api/v1/oauth/userinfo` |
| Callback to register | `https://<Collector Disk API>/api/v1/auth/oauth/nextpull/callback` |
| Client secret | made by the user: `openssl rand -hex 32`. Collector Disk gets the secret, Next Pull gets its hash. |

## Progress

- Done: all nine requirements, on a throwaway local Postgres with made-up accounts. The root `.env` was not used.
- Checks:
  - 56 API checks passed: request, redirect address, PKCE, consent, client secret, expiry, reuse, blocked and deactivated accounts, changed password, unconfirmed email.
  - 13 more passed. The access token changed nothing on 110 other routes, deletion removes everything, limits work, shop sign-in and sign-out work, and the API log held no secret, token, code or email.
  - Production mode: consent without a CSRF token is refused, and the token route works without one. With a setting missing, the feature is off.
  - Browser: signed out, signed in, Cancel, Continue and a remembered account. Checked at 390 px dark in English and 1280 px light in Arabic.
  - API and storefront typecheck passed. ESLint passed on the new API files. The storefront has no ESLint setup. `fallow audit` gave `warn`, not `fail`: 9 functions without automated tests.
- Found and fixed while testing: 12 exchanges at the same moment locked up every database connection of the API, because the exchange asked for a second connection. It now uses one. 40 at once pass.
- Not checked: automated tests, checkout, Google sign-in on the way to `/connect`, a new sign-up on the way to `/connect`, a screen reader, real HTTPS, Cloudflare and the production cookie domain.

## Decisions

- 2027-01-01, user: always ask which account to continue with, instead of signing in at once when consent is remembered.

## Open points

- **Automated tests are recommended**, because this guards a live shop: the checks above as `tests/functional/oauth_provider.spec.ts`. Ask the user first.
- **Privacy policy.** Next Pull will share a name and email with Collector Disk. Check whether the published policy covers that.
- **Withdrawing consent** has no page yet. Deleting the account is the only way.
- **A new sign-up** probably loses the return to Collector Disk at the email confirmation step. The person can press the button again.
