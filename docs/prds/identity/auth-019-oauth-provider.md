# AUTH-019: Continue with Next Pull in Collector Disk

## Outcome and scope

A person signs in to Collector Disk with their Next Pull account. Next Pull is an OAuth 2.0 provider for one client, Collector Disk. Collector Disk's own side is not part of this product.

## Requirements

- Authorization code flow with PKCE `S256` and a required `state`. The redirect address must equal a configured one exactly.
- A person without a storefront session logs in first, then returns to the request.
- `/connect` asks for consent in English or Arabic, names the account and what is shared, and offers Continue and Cancel. Consent is remembered for each account, so later sign-ins skip the page. The browser title and back button follow the page language.
- Collector Disk receives only the user id, email, whether the email is confirmed, and full name.
- A code works once, for 60 seconds. A refused exchange uses it up. Using it again cancels the token it gave.
- The access token lasts 5 minutes, opens only `userinfo`, and is refused by every other route. It is stored in `oauth_grants`, never in `auth_access_tokens`. There is no refresh token.
- Codes and tokens are stored hashed and are never logged.
- Blocked, deactivated and deleted accounts are refused at every step. Deleting an account removes its consents, codes and tokens.
- The feature is off until `API_OAUTH_CLIENT_ID`, `API_OAUTH_CLIENT_SECRET_HASH` and `API_OAUTH_REDIRECT_URIS` are set.
- Another site cannot frame `/connect`.
- If the account lookup fails, `/connect` shows the shared error page with Try again.

## Acceptance and verification

- Sign in from a client while signed out, signed in, and after agreeing before. Cancel returns `access_denied` with the same `state`.
- Try a wrong client, redirect address, secret, verifier, an expired code and a used code. None gives access, and a wrong redirect address is never followed.
- Exchange one code many times at once. At most one call succeeds.
- Send the access token to account and order routes. Each answers as it does without a token.
- Check storefront sign-in, sign-out and checkout as before.
- Check `/connect` in both languages, dark and light, at phone and desktop width, and by keyboard.

## UI Page Used

- `/connect` (public storefront)
- `/login` (public storefront)

## Backend API Route Used

- `GET /api/v1/oauth/authorize` sends the browser to login, to consent, or back to the client.
- `POST /api/v1/oauth/authorize` records the answer from `/connect`. Needs the session and the CSRF token.
- `POST /api/v1/oauth/token` exchanges a code. Called by Collector Disk's server with its secret.
- `GET /api/v1/oauth/userinfo` returns `sub`, `email`, `email_verified` and `name`.
- `GET /api/v1/auth/me` names the account on `/connect`.

## Related Files

- `apps/api/app/controllers/oauth_provider_controller.ts`
- `apps/api/app/services/oauth_provider_service.ts`
- `apps/api/app/models/oauth_consent.ts`
- `apps/api/app/models/oauth_grant.ts`
- `apps/api/database/migrations/1798700000000_create_oauth_provider_tables.ts`
- `apps/api/start/routes/v1/oauth.routes.ts`
- `apps/api/start/limiter.ts`
- `apps/api/config/shield.ts`
- `apps/api/app/controllers/identity_controller.ts` removes the records when an account is deleted.
- `apps/public-web/app/(auth)/connect/page.tsx`
- `apps/public-web/app/(auth)/connect/connect-form.tsx`
- `apps/public-web/app/error.tsx`
- `apps/public-web/next.config.ts`
- `apps/public-web/src/lib/clients/adonis.ts`
- `packages/api-contracts/src/client.ts`
- [Task 015](../../tasks/015-oauth-provider.md), with the threat review

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
