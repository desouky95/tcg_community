# AUTH-007: Recover forgotten password

## Outcome and scope

An active, unblocked user can request a password reset email and set a new password by proving access to their current mailbox. Reset revokes previous web sessions and API access tokens. Mobile OTP recovery remains suspended.

## Requirements

- Mock the active password-reset request and confirm endpoints. The retired mobile OTP routes return HTTP 410.

- Match the address case-insensitively and return the same 202 acknowledgement for every request. Deliver only to eligible accounts with an email address, including accounts with unverified email.
- Share the signup-email send budget of 30 per minute and enforce a 60-second resend cooldown per account. Issuing a new link invalidates the previous link. Failed delivery invalidates its link.
- Use a hashed, single-use, 30-minute token bound to the user and their current email. Put the proof in the storefront URL fragment and use HTTPS outside development. The storefront keeps the proof in memory and removes the fragment from the current history entry when the form loads.
- Apply the signup password rules and require confirmation. Consume the proof, save the password and increment user version, delete all access tokens, confirm the email and remove linked social sign-ins in one transaction. A stranger may have linked their own; the owner links again at the next sign-in. A password fingerprint mismatch rejects prior web sessions.
- Provide localized email, neutral request feedback, and a storefront recovery action for an expired or invalid link.
- The new-password and confirm fields use `AuthPasswordInput` with an eye toggle; its labels follow the page language ("Show/Hide password", "إظهار/إخفاء كلمة المرور").

## Acceptance and verification

- Request from Collector Disk and the storefront. Confirm the same acknowledgement for eligible, unknown, blocked, and inactive addresses, with delivery only for the eligible address and no duplicate during cooldown.
- Follow the email link, confirm the new password, and sign in. Check that the old password, an existing web session, and old access tokens are rejected.
- Check that expired, reused, mismatched-user, and tampered links return 422. The storefront offers a new-link action. The old mobile route returns 410.

## UI Page Used

- Collector Disk `/forgot-password` redirects to storefront `/forgot-password`, keeping the query string.
- Storefront `/login` and `/account` link to `/forgot-password`. The email opens storefront `/reset-password?lang=<locale>`, which returns to storefront `/login` after success.

## Backend API Route Used

- POST `/api/v1/auth/password-reset/request` (`auth.password_reset_request`) accepts `email` and returns 202 with `data.accepted`.
- POST `/api/v1/auth/password-reset/confirm` (`auth.password_reset_confirm`) accepts `user`, `token`, `password`, and `passwordConfirmation`. Success returns 200 with `data.passwordReset`. Invalid proofs return 422 with `invalid_password_reset`.
- POST `/api/v1/auth/password-recovery` (`auth.password_recovery`) returns 410.

## Related Files
- packages/ui-web/src/components/patterns/auth-input/index.tsx

- `apps/api/start/routes/v1/auth.routes.ts`, `apps/api/app/controllers/auth_controller.ts`, and `apps/api/app/validators/user.ts`
- `apps/api/app/services/password_reset_service.ts`, `identity_service.ts`, `signup_email_service.ts`, and `verification_mail_service.ts` in the same services directory
- `apps/api/app/middleware/auth_middleware.ts` and `admin_middleware.ts` in the same middleware directory
- `apps/api/.adonisjs/client/registry/`, `packages/api-contracts/src/client.ts`, and `packages/emails/src/account.tsx`
- `apps/web/src/App.tsx`
- `apps/public-web/app/(auth)/forgot-password/page.tsx` and `apps/public-web/app/(auth)/reset-password/page.tsx`
- `apps/public-web/src/components/PasswordRecoveryPage.tsx`, `PasswordRecoveryForms.tsx`, and `LoginForm.tsx` in the same components directory
- `apps/public-web/app/(shared-layout)/account/account-hub.tsx`

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
