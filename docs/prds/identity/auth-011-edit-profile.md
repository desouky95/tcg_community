# AUTH-011: Edit profile

> Temporary mobile-verification suspension: this policy supersedes the OTP behavior described below until verification is restored. Password signup creates an unverified account (201), issues no challenge, and sends the user to password login. Password login permits unverified accounts while retaining password, blocked-account, and active-status checks. Mobile edits clear verification without issuing a challenge. OTP issuance, verification, sign-in, recovery, and social signup/verification routes return 410; recovery never bypasses ownership proof. Existing verification flags are not bulk changed.



## Outcome and scope

Validated profile fields are persisted.

## Requirements

- Changing the email address clears its verification status. The account remains accessible and the user can verify the new address from Profile.
- Changing the email or full name also updates the linked Medusa customer through the private `customer-link` bridge, after the profile is saved and without delaying the response. Users never linked to Medusa are skipped; a failed sync is logged and the next checkout link retries it. Medusa Admin cannot edit a registered customer's email by design, so this profile is the place to change it.

- Account selection fields use the shared accessible Select component.

- Profile editing uses the shared storefront form and surface components.

- The storefront account hub presents this feature in its corresponding linkable account tab, using sidebar navigation on desktop and scrollable tabs on mobile.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- Manual verification for the temporary policy: signup returns 201 without an OTP challenge; the storefront goes to login; valid passwords work for unverified active accounts; wrong passwords and blocked accounts remain denied. Disabled OTP routes return 410 without writes. Mobile edits do not issue a challenge or redirect to verification. Existing OTP tests describe the suspended behavior and need revision when testing is authorized.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Change the email of a user who has checked out before: in Medusa Admin the customer shows the new email shortly after, and old orders keep the email they were placed with.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/web/src/pages/ProfileEdit.tsx. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/public-web/app/(shared-layout)/account/page.tsx
- apps/web/src/pages/ProfileEdit.tsx (`/profile/edit`): shared `Field`, `Input`, `Select`, `Switch` and `Button`; Egyptian-mobile validation matching the API; API 422 `error.details` mapped onto fields (taken email or mobile); only edited fields are sent and Save stays disabled until something changes; translated loading, load-failure and save-failure states.

## Backend API Route Used
- The account profile GET route uses the distinct generated name `account.profile.show`.
- GET /api/v1/account/profile
- PUT /api/v1/account/profile

## Related Files
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/app/controllers/profile_controller.ts
- apps/api/app/services/commerce_customer_service.ts
- apps/backend/src/api/store/community/customer-link/route.ts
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
- apps/public-web/app/(shared-layout)/account/account-settings.tsx
- apps/public-web/app/(shared-layout)/account/account-hub.tsx
- apps/public-web/app/(shared-layout)/account/commerce-sections.tsx
- apps/api/app/controllers/profile_controller.ts
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/account.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- packages/ui-web/src/components/primitives/field/index.tsx
- packages/locale/src/locales/en/common.json
- packages/locale/src/locales/ar/common.json

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
