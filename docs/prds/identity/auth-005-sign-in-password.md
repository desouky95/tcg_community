# AUTH-005: Sign in with password

> Temporary mobile-verification suspension: this policy supersedes the OTP behavior described below until verification is restored. Password signup creates an unverified account (201), issues no challenge, and sends the user to password login. Password login permits unverified accounts while retaining password, blocked-account, and active-status checks. Mobile edits clear verification without issuing a challenge. OTP issuance, verification, sign-in, recovery, and social signup/verification routes return 410; recovery never bypasses ownership proof. Existing verification flags are not bulk changed.



## Outcome and scope

Valid credentials create an authenticated session.

## Requirements

- Password sign-in establishes the session. Storefront entry checks email verification separately and redirects signed-in shoppers with unverified email to /verify-email.

- After storefront sign-in, use Next.js navigation and refresh session-dependent content. For a Collector Disk destination, navigate the browser to the collector application.

- Before browser auth mutations, the storefront Axios client awaits `GET /api/v1/auth/csrf`. Concurrent submissions share an in-flight bootstrap; bootstrap failures prevent the mutation. Shield issues the XSRF cookie through its normal middleware.
- Production requires credentialed CORS for the storefront origin and `API_SESSION_COOKIE_DOMAIN=next-pull.com` so storefront JavaScript can read the XSRF cookie.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Storefront login and signup offer Google sign-in when configured. The button and One Tap share a session-bound nonce. Registration and recovery verification codes remain supported.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- Check that the desktop authentication panel uses readable light text on Signal Navy, with lime emphasis on the headline and visible focus on the logo link.

- Check that storefront sign-in uses a readable primary button, an underlined signup link, and visible field and form error states in both themes.

- With an existing unverified session, open a filtered shop URL directly and via storefront navigation. Confirm the email, then retry the original URL and verify the filters are preserved. Repeat with a verified session and as a guest.

- Manual verification for the temporary policy: signup returns 201 without an OTP challenge; the storefront goes to login; valid passwords work for unverified active accounts; wrong passwords and blocked accounts remain denied. Disabled OTP routes return 410 without writes. Mobile edits do not issue a challenge or redirect to verification. Existing OTP tests describe the suspended behavior and need revision when testing is authorized.

- With browser cookies cleared, an auth submission first completes the uncached CSRF GET (204), then sends the session cookie and `X-XSRF-TOKEN` on the POST. A failed bootstrap must prevent the POST. Verify manually in production-like HTTPS; local development disables CSRF checks.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/web/src/pages/Login.tsx; apps/api AuthController.login. This pointer is not a fresh implementation audit.

## UI Page Used
- `/verify-email` (required for unverified shoppers entering the storefront)
- `/login` and `/login/facebook` (public storefront)
- /login

## Backend API Route Used

- `GET /api/v1/auth/me` supplies the signed-in shopper’s email verification status.
- GET /api/v1/auth/csrf
- `GET /api/v1/auth/oauth/google/nonce` and `POST /api/v1/auth/oauth/google/token` support Google sign-in. `/api/v1/auth/oauth/{facebook,google}/{pending,link}` supports account linking. See [AUTH-001](./auth-001-register-account.md) for Google completion and retry behavior.
- The disabled social signup and verification POST routes use Tuyau names `auth.oauth_signup` and `auth.oauth_verify`.
- POST /api/v1/auth/login

## Related Files

- `apps/public-web/src/lib/auth/google-identity.ts` shares Google initialization and refreshes the nonce and button on failure.
- `apps/public-web/proxy.ts` applies the storefront verification redirect.
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- packages/api-contracts/src/types.ts
- apps/public-web/src/components/SignupForm.tsx
- apps/public-web/src/components/LoginForm.tsx
- apps/public-web/app/(auth)/signup/page.tsx
- apps/public-web/app/(auth)/verify-otp/page.tsx
- apps/public-web/app/(auth)/login/otp/page.tsx
- apps/public-web/app/(shared-layout)/account/account-hub.tsx
- apps/web/src/pages/ProfileEdit.tsx
- apps/web/src/pages/Signup.tsx
- apps/public-web/src/lib/clients/adonis.ts
- packages/api-contracts/src/client.ts
- apps/api/config/shield.ts
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- apps/web/src/pages/Login.tsx

An existing account whose email is verified is linked automatically when Google reports the same verified email (case-insensitive); any other existing account must sign in with its password and explicitly confirm linking; a new account is created and linked only after mobile verification. Pending identities expire after 20 minutes and no identity is linked to an account with an unverified email. Provider access tokens are not stored. Production signup remains blocked until OTP delivery is configured.

Related social sign-in implementation: `apps/api/app/controllers/facebook_auth_controller.ts`, `apps/api/app/services/facebook_identity_service.ts`, `apps/api/database/migrations/1792700000000_create_facebook_identities.ts`, `apps/public-web/src/components/FacebookCompletion.tsx`, and `apps/api/docs/facebook-login.md`. The same routes are available for both providers; existing Facebook paths remain supported. Pending records created before the provider migration default to Facebook. Lucid models `apps/api/app/models/pending_external_identity.ts` and `apps/api/app/models/external_identity.ts` own social identity persistence; pending signup and OTP verification remain transaction-bound. The shared authentication shell uses document scrolling; provider-branded controls are currently hidden on the storefront, and public login preserves a safe return path when navigating to signup. Public login, signup, OTP verification, and provider-neutral social completion run in `apps/public-web`; Google sign-in uses Google Identity Services (button and One Tap) in the browser; the API verifies the Google ID token and owns the session. Facebook sign-in is unavailable until a provider flow is reintroduced. Collector Disk entry points preserve a collector destination; public entry defaults to the public site. The `social_auth_attempts` table from `1792900000000_create_social_auth_attempts.ts` is no longer used and may be dropped later.

The public login page uses a quieter, compact authentication shell and responsive two-column controls on larger screens while retaining its existing sign-in methods and accessible form behavior. Smaller or zoomed viewports may scroll to keep all controls accessible. In quiet mode, `packages/ui-web/src/components/patterns/auth-shell/index.tsx` drops the eyebrow, decorative frame, banner, location strip, and footer labels, and uses lighter, smaller headings so the form leads; the non-quiet shell used by `apps/web` is unchanged.

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
