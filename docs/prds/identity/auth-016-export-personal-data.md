# AUTH-016: Export personal data


## Outcome and scope

A traceable, expiring personal-data export is queued and delivered.

## Requirements

- The production bundle runs the database queue worker. Store generated exports in PostgreSQL so download and expiry work after a restart. Expiry clears the export payload.

- Collector Disk `/settings` shows the latest export status and the expiry date when the export is ready. Users can check a queued request, download a ready export, or request a new export after failure or expiry.

- Personal-data export controls use shared storefront surface components.

- The storefront account hub presents this feature in its corresponding linkable account tab, using sidebar navigation on desktop and scrollable tabs on mobile.

- The account hub requests exports, displays their status, and offers authenticated downloads until expiry. Exports contain profile, collection and conversation data.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

- The export includes the user's latest recorded IP (`last_ip`) and country (`country_code`); account anonymization clears both.

## Acceptance and verification

- In Collector Disk, verify first request, queued refresh, ready download, failure retry, and expiry. Check that an expired or failed request has a new request action.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: No current implementation. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/web/src/pages/AccountSettings.tsx (`/settings`)
- apps/public-web/app/(shared-layout)/account/page.tsx

## Backend API Route Used
- POST /api/v1/account/privacy-exports
- GET /api/v1/account/privacy-exports
- GET /api/v1/account/privacy-exports/:id/download

## Related Files
- apps/web/src/lib/account-settings-locale.ts
- apps/web/src/lib/i18n.ts
- apps/public-web/app/(shared-layout)/account/account-settings.tsx
- apps/api/app/jobs/privacy_export.ts
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/account.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- apps/web/src/App.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
