# CAT-017: Create missing-list draft product

## Outcome and scope

Administrators create draft products from an external card collection or CSV, then export and import a product CSV to update card prices, quantities, and availability, including collections with thousands of cards.

## Requirements

- The create form accepts up to 5,000 validated cards and creates a draft product. External collection selection uses the authenticated card-catalog collection endpoints under `/admin/card-catalog/collections`; the retired Card Collections product-creation page and endpoint are not used.
- The create endpoint accepts request bodies up to 2 MB; larger bodies remain rejected.
- The product manager exports a CSV containing each variant ID, card identity, section, type, price, quantity, and availability.
- CSV headers are matched case-insensitively and in any order. The create CSV requires `number,name,price,quantity`; the update CSV requires `variant_id,card_number,card_name,price,quantity,active`. Both accept optional `section` and `type` columns, which may be empty and are never imported.
- The create CSV template includes empty `section` and `type` columns. Lists created from a collection store each card's catalog section and type (rarity) in variant metadata (`card_section`, `card_type`) so the exported CSV includes them; CSV-created and older lists export them empty.
- Variants keep the card order given at creation (the catalog API order for collection lists, file order for CSV lists) via `variant_rank`; the manage page and exported CSV list cards in that order. Lists created before this have rank 0 for every variant and keep database order.
- Import accepts a complete CSV matching every product variant once; invalid or incomplete files do not change the draft.
- Imported values are reviewed in the product manager and saved through the existing update route.
- The update endpoint accepts request bodies up to 2 MB; larger bodies remain rejected.
- Authentication, validation, and stock-location checks remain enforced.
- The Missing lists page lists only missing-list products, filtered and paginated on the server with title search.
- Card editing uses a paginated table (50 rows) with search, an "All / Need attention / Available" view, and one summary of invalid cards instead of per-row alerts; inputs flag their own errors.
- Collections are chosen from a searchable, paginated table in a focus modal; choosing one loads its cards.
- The create button states what is still missing; leaving a page with unsaved card edits asks for confirmation; creating navigates to the new list's manage page.
- Pages use Medusa admin sections and breadcrumbs.

## Acceptance and verification

- A large valid collection request within the configured limit reaches validation and creates a draft.
- Requests over 2 MB are rejected by the JSON body parser.
- Existing authentication and card validation remain in place.
- Exported CSV can be re-imported without edits; duplicate, unknown, missing, or malformed variant rows are rejected.
- Imported quantity, price, and availability changes persist after save.

## UI Page Used

- `apps/backend/src/admin/routes/missing-list/page.tsx`
- `apps/backend/src/admin/routes/missing-list/external/page.tsx`
- `apps/backend/src/admin/routes/missing-list/import/page.tsx`
- `apps/backend/src/admin/routes/missing-list/[id]/page.tsx`
- `apps/backend/src/admin/routes/missing-list/components/create-form.tsx`
- `apps/backend/src/admin/routes/missing-list/components/csv.ts`
- `apps/backend/src/admin/routes/missing-list/components/card-table.tsx`
- `apps/backend/src/admin/routes/missing-list/components/collection-picker.tsx`
- `apps/backend/src/admin/routes/missing-list/components/use-unsaved-guard.ts`
- `apps/backend/src/admin/routes/missing-list/components/__tests__/csv.unit.spec.ts`

## Backend API Route Used

- `GET /admin/card-catalog/collections` and `GET /admin/card-catalog/collections/:id` — authenticated catalog selection for the missing-list create form.
- `GET /admin/missing-lists` — server-filtered list (`q`, `limit`, `offset`).
- `POST /admin/missing-lists`
- `GET /admin/missing-lists/:id`
- `POST /admin/missing-lists/:id`

## Related Files

- `apps/backend/src/api/admin/card-catalog/collections/route.ts`
- `apps/backend/src/api/admin/card-catalog/collections/[id]/route.ts`
- `apps/backend/src/api/middlewares.ts`
- `apps/backend/src/api/admin/missing-lists/route.ts`
- `apps/backend/src/api/admin/missing-lists/[id]/route.ts`
- `apps/backend/src/api/admin/missing-lists/validators.ts`
- `apps/backend/src/workflows/missing-list.ts`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
