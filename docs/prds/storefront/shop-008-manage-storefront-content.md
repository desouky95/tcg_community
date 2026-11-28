# SHOP-008: Manage storefront content


## Outcome and scope

An authorized editor publishes storefront content.

## Requirements

- Referenced application configuration reads root `.env` names directly: `BACKEND_*`, `CMS_*`, `PUBLIC_WEB_* / NEXT_PUBLIC_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Native Medusa product types `Coming Soon` and `Pre-order` are created idempotently by `seed-product-availability-types.ts` during `medusa db:migrate`; the same file can be run with `medusa exec ./src/migration-scripts/seed-product-availability-types.ts`. Assign these exact type values in Medusa Admin product organization. Product publication remains separate: publish and assign the sales channel to make a product visible. Pre-order variants require available stock or enabled backorders. CMS missing-list metadata and media remain independent of these availability types.

- Medusa search and workflow integrations retain typed query and logger dependencies during production builds.

- The storefront caches published homepage and transition content with the Next.js hours profile. Strapi publish, unpublish, and delete webhooks expire both reads on demand.
- Homepage collection products use a two-minute revalidation interval. Missing-list visuals retain the minutes profile, with outage fallback outside the cache.

- Strapi owns editorial content and publication; Next.js displays published content only.
- In Dev Compose, the storefront fetches Strapi content over the Compose network and serves browser-facing media URLs using the public Strapi origin.
- If optional page-transition content is unavailable, the shared storefront layout still renders without transition images.
- Editors arrange hero and selected-product sections in the homepage dynamic zone. Product details and prices remain owned by Medusa.
- Standard cards in homepage collection sections use a four-line scrollable title area at phone widths and wrap the full title at wider widths.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.

- Editors can add a latest-products section and choose its Medusa collection using authenticated collection search. Products are ordered newest first and limited by the editor.

- Medusa product and variant changes synchronize to Strapi by Medusa ID with unique product handles and retryable failures. Prices, inventory, and storefront product type remain owned by Medusa.
- Storefront classification reads Medusa product metadata (`type: "missing_list"`); editors add pack thumbnails and sticker images to the corresponding CMS records.

- Authorized Medusa administrators can sync an individual product and its variants to Strapi from the product details page.

## Acceptance and verification

- Manually run the availability-type seed twice and verify each type exists once, assign each to a published product, and confirm storefront labels and purchasing behavior. Confirm existing product types and assignments are preserved.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.
- Warm the storefront cache, publish or unpublish a homepage or transition entry, and verify the next fresh server request reflects the change. Repeat with an invalid bearer secret and verify the webhook returns HTTP 401.
- Open the localhost storefront and verify that local hero, banner and transition images load through the published Strapi port. Verify absolute storage URLs still load from their original hosts.

## UI Page Used

- Medusa Admin → Content → Storefront Navigation → Next Pull Storefront Navigation. This published JSON item supplies the header menu. Publish edits there to change sections, order, labels, destinations, and promotional copy.
- Medusa Admin product details — native product type selection under organization.
- `apps/public-web/app/(shared-layout)/page.tsx` — renders the published homepage.
- `apps/public-web/app/(shared-layout)/layout.tsx` — uses optional page-transition content.
- Strapi Content Manager — synced Product records and their thumbnail/sticker media.

## Backend API Route Used

- `GET /content/storefront-navigation/items/next-pull-storefront-navigation` — reads the published Medusa navigation document.
- Native Medusa Admin product type and product update APIs — maintain and assign availability types.
- `POST /api/revalidate/strapi` — expires the published Strapi storefront content cache after an authenticated webhook. Configure the webhook URL in Strapi and subscribe to entry publish, unpublish, and delete. Set its Authorization header to `Bearer <secret>` and set the same value in the storefront runtime as `PUBLIC_WEB_STRAPI_WEBHOOK_SECRET`.
- `GET /api/homepage` — retrieves published homepage sections.
- `POST /admin/products/:id/sync-cms` — synchronizes one product to Strapi.
- Medusa product lifecycle events — synchronize product type and catalog fields.
- Strapi Content API: `GET /api/products` — provides product media to storefront cards.
- Medusa Store API: `GET /store/products` — provides product metadata for card classification.

## Related Files

- apps/backend/src/scripts/seed-storefront-navigation.ts
- apps/backend/src/scripts/storefront-navigation.json
- apps/public-web/src/lib/catalog/storefront-navigation.server.ts
- apps/public-web/src/components/homepage-product-section.tsx
- apps/backend/src/migration-scripts/seed-product-availability-types.ts
- apps/backend/src/modules/card-catalog/service.ts
- apps/backend/src/modules/collection-sale/service.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx
- apps/public-web/app/api/revalidate/strapi/route.ts
- apps/public-web/src/lib/catalog/product-card-visuals.server.ts
- .env.example
- apps/public-web/src/lib/cms/homepage.server.ts
- apps/public-web/src/lib/catalog/homepage-product-queries.ts
- apps/public-web/src/lib/catalog/homepage-product-data.ts
- apps/public-web/src/lib/clients/strapi.server.ts
- apps/public-web/src/lib/clients/medusa.ts
- apps/public-web/tests/homepage-product-queries.test.mjs
- apps/cms/tests/medusa-collections.test.cjs
- apps/cms/src/api/homepage/content-types/homepage/schema.json
- apps/cms/src/components/homepage/product-section.json
- apps/cms/src/components/homepage/latest-products.json
- apps/cms/src/plugins/medusa-collections/strapi-server.js
- apps/cms/src/admin/components/MedusaCollectionInput.tsx

- apps/backend/src/subscribers/sync-strapi-product.ts
- apps/backend/src/integrations/strapi/product-sync.ts
- apps/backend/src/admin/widgets/product-cms-sync.tsx
- apps/backend/src/api/admin/products/[id]/sync-cms/route.ts
- apps/backend/src/workflows/sync-product-cms.ts
- apps/cms/src/api/product/content-types/product/schema.json
- apps/cms/types/generated/contentTypes.d.ts
- packages/strapi-client/src/generated/types.ts
- apps/cms/src/api/product-variant/content-types/product-variant/schema.json

## After Implementation

- Seed the initial document from the repository root with `pnpm --filter @tcg/medusa exec medusa exec ./src/scripts/seed-storefront-navigation.ts`, using the intended Medusa environment. An existing item is preserved. The JSON seed can also be pasted into a JSON-format Medusa Content item with collection slug `storefront-navigation` and item slug `next-pull-storefront-navigation`.
- Each label uses `{ "en": "...", "ar": "..." }`. Array order is display order. Use `href` for a same-store route, `category` or `collection` for a Medusa ID or handle, `childrenOf` for category descendants, and `collections: true` for the current collection feed. IDs keep resolving after handle changes. Optional `all` and `promo` destinations follow the same link rules. Add `name_ar` or `title_ar` metadata to localize dynamically populated records.
- Allow a few minutes for the Medusa Content and storefront caches to refresh after publication.
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
