# AUTH-010: View own profile


## Outcome and scope

The authenticated user receives their private profile.

## Requirements

- Account panels use the shared storefront surface components.
- The Profile tab offers email verification when the current address is unverified. The user can follow the link to request a new confirmation email.

- The storefront account hub presents this feature in its corresponding linkable account tab, using sidebar navigation on desktop and scrollable tabs on mobile.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- Verify profile text and icons meet 4.5:1 in light and dark (text uses `brand-ink`, never the navy `primary` fills).
- Loading states for the account hub use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- Build maintenance: The collector profile synchronizes returned reputation points through the existing setUser store action. Verified by the collector production build; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/web/src/pages/Profile.tsx. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/public-web/app/(shared-layout)/account/page.tsx

## Backend API Route Used
- The account profile GET route uses the distinct generated name `account.profile.show`.
- GET /api/v1/account/profile

## Related Files
- packages/ui-web/src/components/primitives/brand-logo/index.tsx
- apps/web/src/store/useStore.ts
- apps/web/src/pages/Profile.tsx
- apps/public-web/app/(shared-layout)/account/account-settings.tsx
- apps/public-web/app/(shared-layout)/account/account-hub.tsx
- apps/public-web/app/(auth)/verify-email/page.tsx
- apps/public-web/app/(shared-layout)/account/commerce-sections.tsx
- apps/api/app/controllers/profile_controller.ts
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/account.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- apps/web/src/App.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
