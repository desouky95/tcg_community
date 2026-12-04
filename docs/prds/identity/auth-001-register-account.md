# AUTH-001: Register an account

> Temporary mobile-verification suspension: this policy supersedes the mobile OTP behavior described below until it is restored. Password signup creates a mobile-unverified account (201) and offers email verification. Password login remains available while retaining password, blocked-account, and active-status checks. Mobile edits clear mobile verification without issuing a challenge. Mobile OTP issuance, verification, sign-in, recovery, and social signup/verification routes return 410; recovery never bypasses ownership proof. Existing verification flags are not bulk changed.



## Outcome and scope

A guest creates an unverified account and a signup verification challenge, then continues to the separate verification page. No authenticated session is created by signup. Existing collection and checklist behavior is unchanged.

## Requirements

- Signed-in shoppers with an unverified email are redirected to email verification when opening the store. They can request a new link and use Continue to store to retry the original page after verifying.

- Password signup sends a branded verification link to the submitted email in the selected storefront language. The link expires after 30 minutes and requires confirmation on the storefront. Resending replaces any earlier link. Guest checkout uses no email code. A guest who ticks Create an account in checkout Contact gets an unverified account created after the order is placed with a temporary username and sign the shopper in (SHOP-005); it sends this same verification link. Its mobile comes from the delivery phone and is left empty when that phone is invalid or already used; `users.mobile` is nullable for this case, while password signup still requires a unique mobile.
- Successful confirmation records email ownership separately from mobile verification. Password sign-in remains available before email verification. Users can request a replacement link if delivery fails or the link expires.

- Show published legal links during registration. Draft links stay hidden. Version-aware terms acceptance requires the backend work in `docs/legal/implementation/backend-requirements.md`.

- After successful password signup, navigate to `/verify-email` through the Next.js router and preserve `destination` and `returnTo` in the sign-in link.
- After successful delivery, show an inbox message. For signed-in users, use the account email for replacement links.

- Before browser auth mutations, the storefront Axios client awaits `GET /api/v1/auth/csrf`. Concurrent submissions share an in-flight bootstrap; bootstrap failures prevent the mutation. Shield issues the XSRF cookie through its normal middleware.
- Production requires credentialed CORS for the storefront origin and `API_SESSION_COOKIE_DOMAIN=next-pull.com` so storefront JavaScript can read the XSRF cookie.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Storefront login and signup do not offer social sign-in or code-based sign-in; existing backend routes remain available. Registration and recovery verification codes remain supported.

- Collect full name, username, email, Egyptian mobile number, password and confirmation, and governorate. Enforce the server's validation and uniqueness constraints, including an 8–32 character password.
- Automatically check availability after a 350 ms pause for usernames with 3–50 letters, digits, or underscores. Inside the trailing edge of the input, show a circled check for available names or a circled X for names already in use, with status text available to screen readers. Signup still enforces uniqueness on submission.
- Reject invalid and duplicate registrations. Commit the account before attempting email delivery, and report whether to check the inbox or request a new link. Never expose a password or verification token in the response.
- Store email verification proofs as hashes. Successful issuance replaces the previous link after a 60-second cooldown and within the shared signup budget of 30 sends per rolling minute. Other verification purposes cannot confirm a signup email.
- Show validation and request errors while retaining the form, and prevent duplicate submissions while pending. Email confirmation records ownership without creating a session.
- Legacy mobile OTP delivery is a development-only mock when the mobile flow is enabled. Signup email uses Adonis Mail and Resend.

## Acceptance and verification

- Check that the desktop authentication panel uses readable light text on Signal Navy, with lime emphasis on the headline and visible focus on the logo link.

- On the storefront, check signup and email verification in both themes. The primary action and footer links use the shared auth styles, and confirmation and errors retain explicit text in English and Arabic.

- In dev Compose, register with a test address and open the verification message in Mailpit at `http://localhost:8025`.
- With an existing unverified session, open a filtered shop URL directly and via storefront navigation. Confirm the email, then retry the original URL and verify the filters are preserved. Repeat with a verified session and as a guest.

- Verify signup delivery in English and Arabic, explicit confirmation, expiration, replay rejection, replacement links, and an address change while a link is pending. A delivery failure preserves the new account and shows the resend option.
- Check that successful signup shows the inbox message and that signed-in users can resend from the account flow without typing an email address.

- Manual verification for the temporary policy: signup returns 201 without a mobile OTP challenge and directs the storefront to email verification. Valid passwords work for unverified active accounts. Wrong passwords and blocked accounts remain denied. Disabled mobile OTP routes return 410 without writes. Mobile edits do not issue a challenge or redirect to verification. Existing mobile OTP tests describe the suspended behavior and need revision when testing is authorized.

- With browser cookies cleared, an auth submission first completes the uncached CSRF GET (204), then sends the session cookie and `X-XSRF-TOKEN` on the POST. A failed bootstrap must prevent the POST. Verify manually in production-like HTTPS; local development disables CSRF checks.

- When the legacy mobile signup flow is enabled, a valid submission creates one unverified user and one mobile signup challenge and returns 202. Only subsequent successful mobile verification establishes an authenticated session for that flow.
- Invalid, duplicate and failed requests do not create a partial registration. A verified user's login challenge remains separate from signup challenges.
- On storefront and Collector Disk signup, type a known taken username and a free username. Verify the circled icons and screen-reader announcements, then edit quickly and confirm old results disappear. Check that lookup failures announce that availability could not be checked and signup still validates the username.
- Verify the registration API, transaction rollback, purpose-specific resend and verification, form validation, errors and navigation. Production OTP delivery requires separate implementation and verification.

## UI Page Used
- `/login` and `/login/facebook` (public storefront)
- /signup
- `/verify-email` (public storefront confirmation and resend)

## Backend API Route Used

- `POST /api/v1/auth/commerce/guest/account` — creates an unverified account from the order just placed in this browser (SHOP-005).

- `GET /api/v1/auth/me` supplies the signed-in shopper’s email verification status.
- GET /api/v1/auth/csrf
- `/api/v1/auth/oauth/{facebook,google}/{redirect,callback,pending,link}` supports social sign-in and account linking. Social completion directs new users to password signup during the suspension.
- The disabled social signup and verification POST routes use Tuyau names `auth.oauth_signup` and `auth.oauth_verify`.
- `GET /api/v1/auth/username-availability?username=…` returns the current availability of a valid username.
- POST /api/v1/auth/signup
- `POST /api/v1/auth/email-verification/confirm` verifies the submitted proof and records email ownership.
- `POST /api/v1/auth/email-verification/resend` accepts replacement requests without exposing account existence.

## Related Files

- `apps/public-web/proxy.ts` applies the storefront verification redirect.
- `packages/emails/src/account.tsx` supplies the localized verification template.
- `apps/public-web/app/(auth)/verify-email/page.tsx` and `verify-email-form.tsx` handle confirmation and resend.
- `apps/api/app/services/signup_email_service.ts` issues and consumes verification links. `verification_mail_service.ts` renders and sends the email through Adonis Mail.
- `apps/api/database/migrations/1793200000000_add_user_email_verification.ts` adds the email verification timestamp.
- `apps/api/database/migrations/1793300000000_make_user_mobile_optional.ts` makes `users.mobile` nullable for guest-order accounts.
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
- `apps/api/app/validators/user.ts` shares username validation across both endpoints.
- `packages/api-contracts/src/client.ts` and `packages/react-query/src/hooks.ts` run the debounced lookup.
- `packages/ui-web/src/components/patterns/signup-username-field/index.tsx` renders the shared field and feedback.
- `apps/mock-api/src/mocks/handlers/auth.ts` supplies availability in mock mode.
- apps/public-web/src/lib/clients/adonis.ts
- packages/api-contracts/src/client.ts
- apps/api/config/shield.ts
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- apps/web/src/pages/Login.tsx

Facebook and Google sign-in use Ally with a state-protected callback. An existing account must sign in with its password and explicitly confirm linking; a new social account is created and linked only after mobile verification. Pending identities expire after 20 minutes and no identity is linked by email alone. Provider access tokens are not stored. Production social signup remains blocked under the mobile-verification suspension.

Related social sign-in implementation: `apps/api/app/controllers/facebook_auth_controller.ts`, `apps/api/app/services/facebook_identity_service.ts`, `apps/api/database/migrations/1792700000000_create_facebook_identities.ts`, `apps/public-web/src/components/FacebookCompletion.tsx`, and `apps/api/docs/facebook-login.md`. The same routes are available for both providers; existing Facebook paths remain supported. Pending records created before the provider migration default to Facebook. Lucid models `apps/api/app/models/pending_external_identity.ts` and `apps/api/app/models/external_identity.ts` own social identity persistence; pending signup and OTP verification remain transaction-bound. The shared authentication shell uses document scrolling; provider-branded controls are currently hidden on the storefront, and public login preserves a safe return path when navigating to signup. Public login, signup, OTP verification, and provider-neutral social completion run in `apps/public-web`; Better Auth handles provider OAuth, with a signed single-use session-bound handoff to Adonis. Collector Disk entry points preserve a collector destination; public entry defaults to the public site. The additive `apps/api/database/migrations/1792900000000_create_social_auth_attempts.ts` migration is required.

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
