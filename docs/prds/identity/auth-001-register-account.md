# AUTH-001: Register an account

> Temporary mobile-verification suspension: this policy supersedes the mobile OTP behavior described below until it is restored. Password signup creates a mobile-unverified account (201) and offers email verification. Password login remains available while retaining password, blocked-account, and active-status checks. Mobile edits clear mobile verification without issuing a challenge. Mobile OTP issuance, verification, sign-in, recovery, and social signup/verification routes return 410; recovery never bypasses ownership proof. Existing verification flags are not bulk changed.



## Outcome and scope

A guest creates an unverified account and a signup verification challenge, then continues to the separate verification page. No authenticated session is created by signup. Existing collection and checklist behavior is unchanged.

## Requirements

- Storefront sign-in, signup and recovery pages are `noindex, follow` through the `(auth)` layout.
- When Google returns no sign-in nonce (the visitor is already signed in), the Google button slot and its "or sign up with your email" divider are not shown.

- Signed-in shoppers with an unverified email are redirected to email verification when opening the store. They can request a new link and use Continue to store to retry the original page after verifying. The page prefills the account email in an editable field: submitting a different address saves it through `PUT /api/v1/account/profile` (which clears verification), then sends the link there; a taken address shows an error. The page only claims a link is waiting after a send in this visit (`status=sent`), since an earlier link may have expired. `POST /api/v1/auth/email-verification/resend` returns 429 with `Retry-After` during the 60-second cooldown only when the caller is signed in as that account; anonymous callers always get 202.

- Password signup sends a branded verification link to the submitted email in the selected storefront language. The link expires after 30 minutes and requires confirmation on the storefront. Confirming needs the account's own session or its password, so nobody can confirm an account that a stranger made with their email. Resending replaces any earlier link. Guest checkout uses no email code. A guest who ticks Create an account in checkout Contact gets an unverified account created after the order is placed with a temporary username and sign the shopper in (SHOP-005); it sends this same verification link. Its mobile comes from the delivery phone and is left empty when that phone is invalid or already used; `users.mobile` is nullable for this case, while password signup still requires a unique mobile.
- Successful confirmation records email ownership separately from mobile verification. Password sign-in remains available before email verification. Users can request a replacement link if delivery fails or the link expires.

- Show published legal links during registration. Draft links stay hidden. Version-aware terms acceptance requires the backend work in `docs/legal/implementation/backend-requirements.md`.

- After successful password signup, navigate to `/verify-email` through the Next.js router and preserve `destination` and `returnTo` in the sign-in link.
- After successful delivery, show an inbox message. For signed-in users, use the account email for replacement links.

- Before browser auth mutations, the storefront Axios client awaits `GET /api/v1/auth/csrf`. Concurrent submissions share an in-flight bootstrap; bootstrap failures prevent the mutation. Shield issues the XSRF cookie through its normal middleware.
- Production requires credentialed CORS for the storefront origin and `API_SESSION_COOKIE_DOMAIN=next-pull.com` so storefront JavaScript can read the XSRF cookie.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Google One Tap (FedCM, `GoogleOneTap` in the root providers) prompts signed-out visitors already signed in to Google on every storefront page except `/login/social`, and returns them to the page they were on (or to the destination of a Google button on that page). `GET /api/v1/auth/oauth/google/nonce` returns `{ nonce: null }` for signed-in visitors, so no prompt shows. Requires `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (same client as `API_GOOGLE_CLIENT_ID`); browsers without One Tap support use the button on login, signup and checkout.
- Storefront login, signup and guest checkout Contact offer Google's own Sign in with Google button (`GoogleSignInButton`, Google Identity Services) when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set; the collector app's Google button opens storefront signup with a collector destination. Facebook and code-based sign-in are not offered. Existing backend routes remain available. Registration and recovery verification codes remain supported.
- One Tap and the Google button share one nonce per sign-in attempt across storefront navigation. After a failed token submission, fetch a new nonce and render the button again so a retry uses the new nonce.

- Collect full name, username, email, Egyptian mobile number, password and confirmation, and governorate. Enforce the server's validation and uniqueness constraints, including an 8–32 character password.
- Emails are stored lowercase and are unique regardless of case; usernames keep their display casing but are unique regardless of case (availability checks too); Egyptian mobiles are stored as `+20XXXXXXXXXX` and a mobile is taken when any stored format of the same number exists. The same rules apply to profile edits and guest checkout accounts. Validation errors use field-specific messages.
- Signup logs validation failures (field and rule only), insert-time duplicates, verification-email failures and success with the user id; submitted values are never logged.
- Automatically check availability after a 350 ms pause for usernames with 3–50 letters, digits, or underscores. Inside the trailing edge of the input, show a circled check for available names or a circled X for names already in use, with status text available to screen readers. Signup still enforces uniqueness on submission.
- Reject invalid and duplicate registrations. Commit the account before attempting email delivery, and report whether to check the inbox or request a new link. Never expose a password or verification token in the response.
- Store email verification proofs as hashes. Successful issuance replaces the previous link after a 60-second cooldown and within the shared signup budget of 30 sends per rolling minute. Other verification purposes cannot confirm a signup email.
- Show validation and request errors while retaining the form, and prevent duplicate submissions while pending. Email confirmation records ownership without creating a session. A wrong password on `/verify-email` shows its error on the password field and returns focus there.
- Legacy mobile OTP delivery is a development-only mock when the mobile flow is enabled. Signup email uses Adonis Mail and Resend.
- Password fields use `AuthPasswordInput` (`packages/ui-web/src/components/patterns/auth-input`): an eye button toggles show/hide, labelled "Show password"/"Hide password" with `aria-pressed`. On `/verify-email` these labels, the back button and the browser title follow the page language.

## Acceptance and verification

- Check that the desktop authentication panel uses readable light text on Signal Navy, with lime emphasis on the headline and visible focus on the logo link.

- On the storefront, check signup and email verification in both themes. The primary action and footer links use the shared auth styles, and confirmation and errors retain explicit text in English and Arabic.

- In dev Compose, register with a test address and open the verification message in Mailpit at `http://localhost:8025`.
- With an existing unverified session, open a filtered shop URL directly and via storefront navigation. Confirm the email, then retry the original URL and verify the filters are preserved. Repeat with a verified session and as a guest.

- Verify signup delivery in English and Arabic, explicit confirmation, expiration, replay rejection, replacement links, and an address change while a link is pending. A delivery failure preserves the new account and shows the resend option.
- Check that successful signup shows the inbox message and that signed-in users can resend from the account flow without typing an email address.
- Sign in as an unverified user an hour after signup and open the store: `/verify-email` asks to request a new link (no "check your inbox") with the account email prefilled. Change it to a new address and send: the profile email updates and the link arrives at the new address. Within 60 seconds of a send, a second send shows the wait message; an address used by another account shows the taken message.
- Force a mail send failure: the API warning log carries the error and user id.

- Manual verification for the temporary policy: signup returns 201 without a mobile OTP challenge and directs the storefront to email verification. Valid passwords work for unverified active accounts. Wrong passwords and blocked accounts remain denied. Disabled mobile OTP routes return 410 without writes. Mobile edits do not issue a challenge or redirect to verification. Existing mobile OTP tests describe the suspended behavior and need revision when testing is authorized.

- With browser cookies cleared, an auth submission first completes the uncached CSRF GET (204), then sends the session cookie and `X-XSRF-TOKEN` on the POST. A failed bootstrap must prevent the POST. Verify manually in production-like HTTPS; local development disables CSRF checks.
- On a fresh storefront login page, confirm One Tap and the button share a single nonce request. After a failed Google token submission, confirm the button uses the refreshed nonce on retry.

- When the legacy mobile signup flow is enabled, a valid submission creates one unverified user and one mobile signup challenge and returns 202. Only subsequent successful mobile verification establishes an authenticated session for that flow.
- Signing up with an existing email, username or mobile in another case or format is rejected with that field's message.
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
- `/api/v1/auth/oauth/{facebook,google}/{pending,link}` supports pending completion and password-confirmed account linking.
- `GET /api/v1/auth/oauth/google/nonce` issues a single-use session-bound nonce; `POST /api/v1/auth/oauth/google/token` (`credential`, optional `destination`, `returnTo`) verifies a Google ID token (Google JWKS, issuer, audience `API_GOOGLE_CLIENT_ID`, nonce) and returns `{ status: 'signed_in', redirectTo }`, `{ status: 'link_required' }` (then `/login/social?provider=google`), 401 or 403. A linked identity signs in; with no link and a Google-verified email no account uses (case-insensitive), it creates a verified, passwordless, mobile-less account with a generated username and links it; any other new identity goes to pending completion.
- The disabled social signup and verification POST routes use Tuyau names `auth.oauth_signup` and `auth.oauth_verify`.
- `GET /api/v1/auth/username-availability?username=…` returns the current availability of a valid username.
- POST /api/v1/auth/signup
- `POST /api/v1/auth/email-verification/confirm` verifies the submitted proof and records email ownership. Without the account's session it answers 422 `password_required` or `wrong_password`, and the link stays usable.
- `POST /api/v1/auth/email-verification/resend` accepts replacement requests without exposing account existence; only the signed-in owner sees the 429 cooldown.

## Related Files
- apps/public-web/app/(auth)/layout.tsx
- packages/ui-web/src/components/patterns/auth-input/index.tsx

- `apps/public-web/proxy.ts` applies the storefront verification redirect.
- `packages/emails/src/account.tsx` supplies the localized verification template.
- `apps/public-web/app/(auth)/verify-email/page.tsx` and `verify-email-form.tsx` handle confirmation, resend and correcting a mistyped account email.
- `apps/api/app/services/signup_email_service.ts` issues and consumes verification links. `verification_mail_service.ts` renders and sends the email through Adonis Mail.
- `apps/api/database/migrations/1793200000000_add_user_email_verification.ts` adds the email verification timestamp.
- `apps/api/database/migrations/1793300000000_make_user_mobile_optional.ts` makes `users.mobile` nullable for guest-order accounts.
- `apps/api/database/migrations/1793500000000_normalize_user_identifiers.ts` lowercases stored emails and adds case-insensitive unique indexes on email and username; it stops when existing accounts collide.
- `apps/api/app/models/user.ts` normalizes email and mobile on save. `apps/api/app/services/checkout_guest_service.ts` checks guest contact conflicts with the same rules.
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
- apps/web/src/App.tsx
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

An existing account whose email is verified is linked automatically when Google reports the same verified email (case-insensitive); any other existing account must sign in with its password and explicitly confirm linking; a new social account is created and linked only after mobile verification. Pending identities expire after 20 minutes and no identity is linked to an account with an unverified email. Social sign-in and linking accept the same accounts as password login (not blocked, active); mobile-unverified email signups can link and sign in with Google during the mobile-verification suspension. Provider access tokens are not stored. The suspended OTP social signup routes stay at 410; instead, a first-time identity whose email the provider verified (Google; Facebook reports unverified) gets an account automatically, and an email already in use still requires password sign-in and explicit linking. Google sign-in needs only `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (build time) and `API_GOOGLE_CLIENT_ID` (same value), and the site origins in the client's Authorized JavaScript origins.

Related social sign-in implementation: `apps/api/app/controllers/facebook_auth_controller.ts`, `apps/api/app/services/google_id_token.ts`, `apps/public-web/src/lib/auth/google-identity.ts`, `apps/public-web/src/components/GoogleOneTap.tsx`, `apps/api/app/services/facebook_identity_service.ts`, `apps/api/database/migrations/1792700000000_create_facebook_identities.ts`, `apps/public-web/src/components/FacebookCompletion.tsx`, and `apps/api/docs/facebook-login.md`. The same routes are available for both providers; existing Facebook paths remain supported. Pending records created before the provider migration default to Facebook. Lucid models `apps/api/app/models/pending_external_identity.ts` and `apps/api/app/models/external_identity.ts` own social identity persistence; pending signup and OTP verification remain transaction-bound. The shared authentication shell uses document scrolling; the Google control shows on storefront login and signup (`apps/public-web/src/components/GoogleSignInButton.tsx`), Facebook stays hidden, and public login preserves a safe return path when navigating to signup. Public login, signup, OTP verification, and provider-neutral social completion run in `apps/public-web`; Google sign-in uses Google Identity Services (button and One Tap) in the browser; the API verifies the Google ID token and owns the session. Facebook sign-in is unavailable until a provider flow is reintroduced. Collector Disk entry points preserve a collector destination; public entry defaults to the public site. The `social_auth_attempts` table from `1792900000000_create_social_auth_attempts.ts` is no longer used and may be dropped later.

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
