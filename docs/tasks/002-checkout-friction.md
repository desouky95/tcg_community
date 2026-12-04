# 002 — Reduce checkout friction: skip Contact for accounts, guest contact without code, post-order account

| Field | Value |
|---|---|
| Status | in review |
| Owner | Claude (in session, no Orca) |
| Worktree | (set by Forge) |
| Branch | (set by Forge) |
| Complexity | critical (identity, account creation, order ownership) |
| Workflow | Claude spec + implementation in session (user: no Orca handoff) |

## Objective

Shoppers reach Delivery faster. Signed-in shoppers skip Contact. Guests give email + phone with no email code. After a guest order is placed, the confirmation page offers "Create an account" (password only), which creates the account and moves that order into it.

Decided by the user (2026-12-04): drop the guest checkout email code, offer account creation only after the order is placed, and collect only a password on that form (username auto-generated, changeable later).

## Context

- PRD: `docs/prds/storefront/shop-005-checkout.md` (must be updated in the same change; also `docs/prds/identity/auth-001-register-account.md` if signup rules change).
- Checkout UI/state: `apps/public-web/app/(shared-layout)/checkout/use-checkout.ts`, `checkout.tsx`, `checkout-confirmation.tsx`, `checkout-bindings.ts`; shared form in `packages/ui-web/src/components/patterns/checkout/index.tsx`.
- Storefront proxy: `apps/public-web/app/api/commerce/customer/route.ts` (`?guest=request|verify` today), `apps/public-web/src/lib/commerce/checkout-actions.ts` (`placeOrder`).
- Adonis: `apps/api/app/controllers/commerce_controller.ts` (`requestGuestCode`, `verifyGuestCode`), `apps/api/app/services/checkout_guest_service.ts`, `apps/api/app/validators/checkout_guest.ts`, routes `apps/api/start/routes/v1/auth.routes.ts`, `CheckoutGuest` model.
- Signup today: `AuthController.signup` + `signupValidator` (`apps/api/app/validators/user.ts`). It requires fullName, unique username, unique email, unique EG mobile, password, governorate. It creates the user unverified and calls `requestSignupEmail`. `users.mobile` is NOT NULL and unique; `governorate` is nullable in the DB.
- Account ↔ Medusa link: `CommerceCustomerService.resolveForUser` → Medusa `POST /store/community/customer-link` (`apps/backend/src/api/store/community/customer-link/route.ts`).
- Medusa guard: `apps/backend/src/api/checkout-authorization.ts`, `apps/backend/src/lib/guest-checkout-proof.ts` (HMAC over cart, customer, email; set by customer-link for guests).
- Unverified signed-in users are redirected to `/verify-email` by `apps/public-web/proxy.ts`. Keep this rule.

## Requirements

### A. Signed-in shoppers skip Contact
- When the session is an account (`syncCheckoutCustomer() === "account"` and linked), checkout opens at Delivery. The account email is used for the cart (`saveContact`) without a Contact click.
- The Contact panel is hidden for signed-in shoppers, or shown as completed/read-only. The account email still appears in Review and on the confirmation page.
- `?step=contact` for a signed-in shopper resolves to Delivery.

### B. Guest Contact = email + phone, no code
- The guest Contact step collects email and phone (EG-friendly phone validation consistent with Delivery). It has no code field, no "Verify email", and no resend.
- On continue, the storefront calls a single guest-contact endpoint, replacing `guest/request` and `guest/verify`. That endpoint links the guest Medusa customer to the cart and sets the guest proof, exactly as `verifyCheckoutCode` does after a successful code today.
- Contact phone prefills the Delivery address phone. Delivery keeps the phone required, as Medusa does.
- Unverified email must not grant identity:
  - Never attach any order to an account by email match.
  - The guest proof remains bound to cart + customer + email.
- Abuse limit: rate-limit the guest-contact endpoint per IP and per cart, using the existing limiter if the API has one. It sends no email.
- Remove now-dead code: OTP send/verify for `guest_checkout`, code validators, and the proxy `?guest=request|verify` branches. Do not drop DB columns or tables (no destructive migration). Check with `fallow dead-code` before deleting.
- Reload behavior: a cart that already has a guest email/customer reopens at Delivery, as the current `verifiedGuestEmail` restore does.

### C. Post-order account creation (guests only)
- After a guest order is placed, the confirmation page shows "Create an account to track this order" with a password + confirmation field (existing `password()` rules). Email, name and phone are shown read-only from the order.
- Authorization: when the order completes, the storefront server issues a one-time, short-lived claim (e.g. 60 min). It is bound to the order ID and the guest email, and kept in an httpOnly cookie or server-side. Only that claim allows account creation for that order. It cannot be reused or brute-forced, and the browser never sees the Medusa customer ID or the service keys.
- The Adonis endpoint (unauthenticated, CSRF-protected, rate-limited) creates the user:
  - email = order email; fullName = shipping first + last name
  - mobile = shipping phone, normalized to the stored format
  - governorate = shipping province if it matches `EGYPT_GOVERNORATES`, else null
  - username = auto-generated, unique, and valid for the `username()` rule (e.g. from the name plus a random suffix), changeable in Profile
  - locale = current; `isVerified`/`emailVerifiedAt` unset
- After creation:
  - Call `requestSignupEmail` (the verification email).
  - Link the Medusa account customer through `CommerceCustomerService.resolveForUser`.
  - Move only the claimed order to that account customer, using a Medusa-supported way to change the order's customer (a service-key-protected backend route).
  - Earlier guest orders with the same email are NOT attached, because the email is unverified.
  - Start the session the same way login does.
- Conflicts:
  - If the email is already used by an account, show "An account already uses this email. Sign in." with no creation and no attach.
  - If the mobile is taken or invalid, show an editable phone field with the validation error.
  - Do not reveal more than signup already does.
- Failure safety: if the user is created but the Medusa link or order move fails, the account still exists. Report a clear message, and make the step retryable or idempotent with the same claim. Never create duplicate users.
- Match whatever legal acceptance the existing signup UI requires (terms/privacy). Reuse its component and wording.
- After success, show "Account created. Check your email to verify." The existing `/verify-email` gate applies on gated pages.

## Out of scope
- Changing the signed-in unverified `/verify-email` rule.
- Attaching earlier guest orders after verification (possible follow-up).
- Phone/WhatsApp verification, CAPTCHA.
- Dropping OTP tables/columns.
- Signup page changes.

## Acceptance criteria
- [ ] A signed-in shopper opening `/checkout` lands on Delivery. The account email is on the cart, in Review and on the confirmation. An order completes and appears in Account.
- [ ] A guest enters email + phone, continues with no code, the phone prefills Delivery, and the order completes. No checkout code email is sent; the order confirmation email still is.
- [ ] Direct Medusa cart completion without the storefront credential or guest proof is still rejected.
- [ ] Guest confirmation shows account creation. Submitting a valid password creates the user (unverified), sends the verification email, signs the shopper in, and the placed order shows in Account orders.
- [ ] Reusing the claim, using another order's claim, or letting the claim expire fails cleanly with no user created.
- [ ] An existing-email account gets a sign-in prompt with no new user. A taken or invalid mobile shows an editable phone field.
- [ ] Earlier guest orders with the same email are not visible in the new account.
- [ ] SHOP-005 PRD updated: requirements, acceptance, routes and related files. AUTH-001 updated if signup-side rules change.
- [ ] `fallow audit` verdict is not `fail`.

## Edge cases and risks
- Typoed guest email: the confirmation email is lost. Show the email clearly in Review; a mismatch is accepted.
- Squatting: someone can create an account with another person's email. This is the same risk as the existing signup and is not fixed here. Mention it in the PRD.
- Cart already linked to an account then signed out: keep the existing 409 "Sign back in" behavior.
- Double submit on the confirmation form: needs idempotency per claim.
- Arabic/English: follow existing locale handling for the email and UI copy.

## Testing
Do not run or create tests (AGENTS.md; user has not requested tests). Existing test files that assert removed OTP behavior (`apps/public-web/tests/checkout.test.mjs`, `packages/ui-web/src/checkout-form.test.jsx`, `apps/backend/integration-tests/http/checkout-authorization.spec.ts`) should be edited so they don't reference removed code, but not run. Run typecheck/lint for touched apps. Report manual verification steps.

## Progress

- Done: A, B and C implemented in the main checkout (uncommitted). SHOP-005 and AUTH-001 updated.
- Deviations from spec:
  - No rate limit on guest contact: the API has no limiter, and the endpoint sends no email.
  - After account creation the page does not refresh. Refreshing redirected the new unverified session to /verify-email and hid the confirmation, including the InstaPay proof button.
  - The claim is an encrypted Adonis cookie (cart + email, 1 day). Medusa limits the claim to 60 minutes after the order.
- Next: user review; decide on fallow complexity findings before commit.
- Checks run (command -> result):
  - `tsc --noEmit` in public-web, api, backend -> no errors.
  - api eslint -> only prettier formatting errors, already present in the same files.
  - `fallow audit` -> fail on complexity/CRAP for the new functions (no tests); no dead code, no duplication.
  - Manual run in the dev Compose stack:
    - Guest: email + phone, no code -> Delivery with phone prefilled -> COD order #14 -> Create account -> 201.
    - DB: user created unverified with username `test_guest_77faf971`, mobile, governorate Cairo. Order #14 moved to the account customer.
    - Signed-in (test user verified in the local DB): `/checkout` opens Delivery, the cart has the account email.

## Review findings

## QA findings

## Log

- 2026-12-04 — Claude — Per user: the email/phone check runs live (400 ms debounce) on typing and on ticking, via read-only `GET guest/availability`; submit still re-checks. Verified: errors appear on tick and on typing, clear on untick and on a new email.
- 2026-12-04 — Claude — Per user: with Create an account ticked, Contact checks that the email and phone are not used by an account (`guest/contact` gets `create_account` + `phone`, 422 field errors) and blocks. Verified: both errors shown for user 8 details; unticked continues; new details continue.
- 2026-12-04 — Claude — Per user: an invalid or already-used delivery phone no longer blocks the guest account; it is created with no mobile (`users.mobile` made nullable, migration 1793300000000). Verified: order #19 with the phone of user 8 → user 9 with no mobile, order account-owned.
- 2026-12-04 — Claude — Per user: account option moved to Contact (checkbox + password); account is created automatically on the confirmation after the order.
- 2026-12-04 — Claude — Implemented in session (user asked for no Orca handoff); manual dev verification done.
- 2026-12-04 — Atlas — Spec written from user decisions (drop guest OTP, post-order account, password-only form). Handed to Forge.
