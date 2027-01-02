# AUTH-017: Delete or anonymize personal data


## Outcome and scope

Eligible profile data is deleted or anonymized while retained records preserve legal integrity.

## Requirements

- Anonymization clears stored privacy export payloads and cancels their records in the account transaction.
- Anonymization removes the account's Collector Disk consents, codes and tokens (AUTH-019).

- Collector Disk `/settings` explains profile anonymization, account disablement, and retained records before revealing the inline password and DELETE confirmation fields. Successful deletion clears the session and returns the user to sign-in.

- Account action panels use shared storefront surface components.

- The storefront account hub presents this feature in its corresponding linkable account tab, using sidebar navigation on desktop and scrollable tabs on mobile.

- The account hub requires the password and DELETE confirmation, then signs the user out after anonymization. Existing retained records and deactivated-account deletion behavior remain in place.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- In Collector Disk, verify confirmation requires both a password and the exact word DELETE. Verify the form reports failure locally and success signs the user out.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: No current implementation. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/web/src/pages/AccountSettings.tsx (`/settings`)
- apps/public-web/app/(shared-layout)/account/page.tsx

## Backend API Route Used
- POST /api/v1/account/privacy-deletions

## Related Files
- apps/web/src/lib/account-settings-locale.ts
- apps/web/src/lib/i18n.ts
- apps/public-web/app/(shared-layout)/account/account-settings.tsx
- apps/api/app/controllers/identity_controller.ts
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/account.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- apps/web/src/App.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
