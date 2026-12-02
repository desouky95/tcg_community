# 001 — Email password reset

| Field | Value |
|---|---|
| Status | done (committed locally, not pushed) |
| Owner | Forge |
| Worktree | /Users/ismailmoustafa/orca/workspaces/tcg_community/reset-password |
| Branch | desouky95/reset-password |
| Complexity | critical (authentication) |
| Workflow | Atlas spec -> Forge -> Atlas review |

## Objective

A user who forgot their password requests a reset link by email, opens it, sets a new password, and every old session and access token stops working.

## Context

- Mobile-OTP recovery is suspended. `POST /api/v1/auth/password-recovery` returns 410 through `auth_controller.mobileVerificationDisabled` (`apps/api/start/routes/v1/auth.routes.ts`). The old OTP logic is in `identity_controller.recoverPassword`.
- Email verification already uses a single-use, hashed, rate-limited link token. **Mirror it:** `apps/api/app/services/signup_email_service.ts` (`requestSignupEmail` / `confirmSignupEmail`), stored in `otp_challenges` through `createOtpChallenge` / `consumeOtp` in `identity_service.ts`. Routes are under `auth/email-verification/{resend,confirm}`.
- The email template already exists: `ResetPassword` in `packages/emails/src/account.tsx` (en and ar, with `resetUrl`). Add a `renderResetPassword` export if one is missing, matching `renderVerifyEmail`. Send it the same way as `verification_mail_service.ts`.
- Session invalidation: `auth_middleware.ts` and `admin_middleware.ts` already reject sessions whose `auth_password_fingerprint` no longer matches the password, so changing the password logs out web sessions. Access tokens must still be deleted (`auth_access_tokens` where `tokenable_id`), as `recoverPassword` does.
- UI: Collector Disk `apps/web/src/pages/Recovery.tsx` (route `/forgot-password`) is a "temporarily unavailable" stub. In storefront `apps/public-web/src/components/LoginForm.tsx`, the "Forgot password?" link is commented out. The storefront already has `app/(auth)/verify-email/` as the pattern for a link-landing page.
- PRD: `docs/prds/identity/auth-007-recover-password.md`.

## Requirements

API (`apps/api`; follow `apps/api/AGENTS.md`):
- `POST /api/v1/auth/password-reset/request` `{ email }`: always returns 202 `{ data: { accepted: true } }`. It never reveals whether the account exists. Send the email only when the user exists, has an email, is active and is not blocked. Email verification is not required, because the link itself proves the user owns the mailbox.
- Token: 32 random bytes, stored hashed in `otp_challenges` with a new purpose `password_reset`, valid for 30 minutes and single use. Apply the same per-user resend cooldown and global send budget as signup email. If sending fails, invalidate the challenge.
- Link: `${API_PUBLIC_WEB_URL}/reset-password?lang=<locale>#user=<id>&token=<token>`. The token goes in the hash so it never reaches server logs. Require https outside dev, as signup email does.
- `POST /api/v1/auth/password-reset/confirm` `{ user, token, password, passwordConfirmation }`. In one transaction, lock the user and consume the token. Then set the password, increment `version` and delete all of the user's `auth_access_tokens`. Return 200 `{ data: { passwordReset: true } }`. An invalid, expired or used token returns 422 `invalid_password_reset`. Validate the password with the same rules as signup.
- Name the routes (`auth.password_reset_request`, `auth.password_reset_confirm`) and keep the Tuyau registry and `packages/api-contracts` in sync if the repo requires it.
- Leave the `password-recovery` 410 route unchanged.

Clients:
- Collector Disk `/forgot-password` (`Recovery.tsx`): an email form that shows a neutral "if an account exists, we sent a link" message, plus loading and error states.
- Storefront: turn the "Forgot password?" link back on and point it to a storefront `/forgot-password` page with the same form. Add a `/reset-password` page that reads `user` and `token` from the hash, asks for the new password twice, and goes to login on success. It must show a clear expired or invalid state with a "request a new link" action.
- Follow the scoped `AGENTS.md` and the `@tcg/ui-web` components. Support en and ar if the surrounding pages do.

## Out of scope

- Restoring mobile-OTP recovery.
- Changing a password while signed in.
- New dependencies.
- Unit tests, unless the user asks for them (repo rule).

## Acceptance criteria

- [x] Request for a known active email sends one email with a working link. An unknown, blocked or inactive email still returns 202 and sends nothing.
- [x] A repeat request inside the cooldown returns 202 and sends no second email.
- [x] Confirm with a valid token changes the password. The old password fails and the new one works.
- [x] After confirm, existing web sessions and access tokens are rejected.
- [x] Reusing the token, an expired token, a token for another user or a tampered token all return 422 and change nothing.
- [x] Both clients complete the flow end to end, and the expired-link state appears.
- [x] AUTH-007 PRD updated (UI pages, API routes, related files). Filename, ID, title and final reminder kept.
- [x] Typechecks passed for the touched apps and `fallow audit` returned `warn`. The owner accepted scoped lint evidence showing no new diagnostics. Existing whole-app lint failures and storefront lint setup are outside this task.

## Edge cases and risks

- Does `otp_challenges.purpose` have a DB check constraint or enum? If so, add a reversible migration for `password_reset` (see `1777000000000_extend_identity_tables.ts` and `1793100000000_add_checkout_otp_recovery.ts`).
- The email must be matched case-insensitively, the same way signup and login store it.
- Account enumeration: the response body and status must not depend on whether the account exists. Keep the timing roughly similar too, for example by not awaiting the send in a way that leaks.
- Bind the token target to the user id and current email, as `target()` does, so changing the email invalidates outstanding links.

## Testing

No automated tests unless the user asks. Run the typecheck and lint for api, web and public-web, then `fallow audit --format json --quiet --explain --gate-marker agent`. Manual run: request, then use the mail log or preview link, then confirm, then log in with the new password. Also check that an old session gets a 401.

## Progress

- Done: Implemented reset delivery, transactional confirmation, Collector Disk and storefront pages, shared API methods, generated Adonis/Tuyau contracts, and AUTH-007. The OTP purpose column accepts strings and needs no migration. Closed R1 by retaining the parsed proof in form state before removing the URL fragment.
- In flight: None.
- Next: Owner commit. Atlas approved R1 by code review and the owner accepted scoped lint evidence.
- Diff: `tcg_community`, assigned local worktree and branch above, HEAD `f69aeb1093430c5166181573693e03b0c6d313a2`. The index is empty, with 15 modified tracked files and six untracked files, including this task file.
- Modified files:
  - `apps/api/.adonisjs/client/registry/index.ts`, `schema.d.ts`, and `tree.d.ts`, plus `apps/api/.adonisjs/server/routes.d.ts`.
  - `apps/api/app/controllers/auth_controller.ts`, `apps/api/app/validators/user.ts`, and `apps/api/start/routes/v1/auth.routes.ts`.
  - `apps/api/app/services/identity_service.ts`, `password_reset_service.ts`, `signup_email_service.ts`, and `verification_mail_service.ts`.
  - `apps/public-web/app/(auth)/forgot-password/page.tsx`, `apps/public-web/app/(auth)/reset-password/page.tsx`, and `apps/public-web/app/(shared-layout)/account/account-hub.tsx`.
  - `apps/public-web/src/components/LoginForm.tsx`, `PasswordRecoveryForms.tsx`, and `PasswordRecoveryPage.tsx`.
  - `apps/web/src/pages/Recovery.tsx` and `packages/api-contracts/src/client.ts`.
  - `docs/prds/identity/auth-007-recover-password.md` and `docs/tasks/001-email-password-reset.md`.
- Checks run:
  - `pnpm --filter @tcg/emails build` passed.
  - `pnpm --filter @tcg/api typecheck`, `pnpm --filter @tcg/web typecheck`, and `pnpm --filter @tcg/public-web typecheck` passed.
  - API and Collector Disk whole-app lint failed before edits via `pnpm --filter @tcg/api lint` and `pnpm --filter @tcg/web lint`. Final `eslint . --format json` from the respective app directories reported 363 API errors and 11 Collector Disk errors plus one warning. No diagnostic intersected an added or modified line.
  - `pnpm --filter @tcg/web exec eslint src/pages/Recovery.tsx` passed.
  - `pnpm --filter @tcg/public-web lint` was unavailable. `pnpm --filter @tcg/public-web exec eslint --config ../web/eslint.config.js --rule 'react-refresh/only-export-components: off' 'app/(auth)/forgot-password/page.tsx' 'app/(auth)/reset-password/page.tsx' 'app/(shared-layout)/account/account-hub.tsx' src/components/LoginForm.tsx src/components/PasswordRecoveryPage.tsx src/components/PasswordRecoveryForms.tsx` passed.
  - `fallow audit --format json --quiet --explain --gate-marker agent` exited 0 with verdict `warn`. No introduced dead-code, duplication, or diff-risk findings.
  - `git diff --check` passed.
  - Local acceptance used `node ace migration:run`, `node ace serve --hmr`, a disposable PostgreSQL database, Mailpit, and Ego Browser. Verified uniform 202s, case-insensitive delivery to an eligible unverified account, one email for three overlapping requests, untouched mobile 410, invalid proof rejection, both client flows, expired-link recovery, old/new password behavior, old-session 401, and actual bearer-token rejection after reset.
  - No unit tests added or run. Production mail and HTTPS configuration were not exercised. Reset delivery runs in the API process after the 202 and may be interrupted by a process restart.
  - R1 rerun: `pnpm --filter @tcg/public-web typecheck` exited 0. `fallow audit --format json --quiet --explain --gate-marker agent` exited 0 with verdict `warn`. `git diff --check` exited 0. Browser QA was not repeated for R1.

## Review findings

- R1, low, fixed and approved by code review. `apps/public-web/src/components/PasswordRecoveryForms.tsx` captures the parsed proof in form state before `history.replaceState` scrubs the fragment while preserving the path, query, and existing history state. The form keeps its proof after cleanup. The owner chose to skip R1 browser QA.
- R2, info, accepted risk. There is no HTTP rate limiter in `apps/api`. Signup-email and reset sends share one global budget of 30 per minute (`reserveEmailLinkSend`), so a flood of reset requests for real emails can delay verification emails for everyone. This was already true of the resend endpoint. Track it separately; it does not block this task.
- Verified OK: request returns 202 and runs the work in the background, so nothing leaks through status or timing. The token is hashed and tied to the user's id and email, so a tampered token matches no challenge. Confirm locks the user, consumes the token, sets the password (hashed by `withAuthFinder`), increments `version` and deletes access tokens. The session fingerprint check logs out web sessions. Moving the signup-email logic into `identity_service.ts` did not change its behaviour.

## QA findings

- Independent browser QA not run (owner's decision).
- 2026-12-02 local preview (throwaway database, Mailpit): a reset request sent straight to the API created one `password_reset` challenge and delivered one email. The owner's browser attempt from the storefront form did not reach the preview API; the cause was not determined.

## Log

- 2026-12-02 — Atlas — Spec written. Email-link reset reuses the signup-email token pattern. Handed to Forge.
- 2026-12-02 — Atlas — R1 approved by code review. The owner accepted scoped lint evidence and chose to skip R1 browser QA. Waiting for the owner to commit.
- 2026-12-02 — Atlas — Committed locally on the owner's instruction; not pushed.
