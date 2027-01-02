# AUTH-014: Manage account preferences


## Outcome and scope

Language, theme, privacy, and communication settings are saved.

## Requirements

- Collector Disk `/settings` groups language, appearance, and communications under Preferences and public profile and collection visibility under Privacy & data. Each group saves independently, keeps edits after a failed save, and reports progress and results beside its save button. A successful preference save applies the selected language and theme.

- Account selection fields use the shared accessible Select component.

- Collector Disk applies the resolved locale to the document language and reading direction at app startup and after language changes, including during loading and error states.

- Preference choices use shared accessible checkbox controls and retain their existing saved values.

- The storefront account hub presents this feature in its corresponding linkable account tab, using sidebar navigation on desktop and scrollable tabs on mobile.

- Language, theme, profile and collection visibility, and email and WhatsApp communication preferences can be saved from the storefront account hub. Stored language and theme preferences do not independently change the storefront appearance.

- The email choice reads “Email me about new products and offers”, is on until the customer turns it off, and is the marketing opt-out for broadcasts (NTF-010). Unsubscribing from a broadcast turns it off. Saving it updates the linked Medusa customer. If Medusa can't be reached, the save reports a failure so the customer can retry. Deactivating or deleting an account opts it out.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- Loading states for account preferences use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- In Collector Disk, save language and visibility separately, verify each request updates its own group, and check that a rejected save preserves drafts. Check the page in English and Arabic, light and dark themes, and at phone and desktop widths.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: Planned /settings route. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/web/src/pages/AccountSettings.tsx (`/settings`)
- apps/public-web/app/(shared-layout)/account/page.tsx

## Backend API Route Used
- GET /api/v1/account/preferences
- PUT /api/v1/account/preferences
- POST /api/v1/internal/marketing-opt-outs (service-only)

## Related Files
- packages/ui-web/src/components/primitives/brand-logo/index.tsx
- apps/web/src/lib/account-settings-locale.ts
- apps/web/src/lib/i18n.ts
- apps/public-web/app/(shared-layout)/account/account-settings.tsx
- apps/api/app/controllers/identity_controller.ts
- apps/api/start/routes/v1/auth.routes.ts
- apps/api/start/routes/v1/account.routes.ts
- apps/api/app/controllers/auth_controller.ts
- apps/api/app/controllers/identity_controller.ts
- apps/web/src/App.tsx
- apps/api/app/services/commerce_customer_service.ts
- apps/api/app/middleware/medusa_service_middleware.ts
- apps/api/app/validators/identity.ts
- apps/backend/src/api/store/community/customer-link/route.ts

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
