# SHOP-009: Manage saved addresses

## Outcome and scope

A signed-in customer can view and manage the delivery addresses saved to their Medusa customer account.

## Requirements

- Save the delivery address from a placed order for its signed-in Next Pull customer when no saved entry matches. Compare recipient, address, and phone fields while ignoring case and spacing in address text and common phone punctuation.

- Referenced application configuration reads root `.env` names directly: `API_*`, `BACKEND_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Deleting a saved address requires confirmation in an accessible dialog; cancellation leaves the address intact.

- The storefront account hub presents this feature in its corresponding linkable account tab, using sidebar navigation on desktop and scrollable tabs on mobile.

- Resolve the customer from the authenticated Next Pull user on the server; never use a browser-supplied customer ID as authorization.
- Allow address creation, editing, and deletion with validation, ownership checks, and actionable loading, empty, success, and failure states.
- Keep the Medusa service key private and preserve profile access during commerce outages.

## Acceptance and verification

- Loading states for saved addresses use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- Place signed-in orders with a new address, the same address, and a distinct address. The customer should see one entry per unique address. A guest order should create no saved address.

- An authenticated customer can manage their own saved addresses, while guests and other customers cannot access or modify them.
- Verify validation, service failures, keyboard access, and persistence through the service boundary.

## UI Page Used
- `/checkout` (delivery address used by the placed order)
- apps/public-web/app/(shared-layout)/account/page.tsx

## Backend API Route Used
- POST /store/carts/:id/complete emits Medusa's `order.placed` event for address saving.
- GET /api/v1/account/commerce/addresses
- POST /api/v1/account/commerce/addresses
- PUT /api/v1/account/commerce/addresses/:id
- DELETE /api/v1/account/commerce/addresses/:id
- POST /store/community/account (service-only Medusa bridge)

## Related Files
- packages/ui-web/src/components/primitives/brand-logo/index.tsx

- apps/api/start/routes/v1/account.routes.ts
- apps/backend/src/subscribers/order-address.ts
- apps/public-web/app/(shared-layout)/account/account-settings.tsx
- apps/public-web/app/(shared-layout)/account/commerce-sections.tsx
- apps/api/app/controllers/commerce_controller.ts
- apps/api/app/services/commerce_customer_service.ts
- apps/backend/src/api/store/community/account/route.ts

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
