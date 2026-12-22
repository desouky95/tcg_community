# CAT-017: Create missing-list draft product

## Outcome and scope

Administrators create draft products from an external card collection or CSV, then export and import a product CSV to update card prices, quantities, and availability, including collections with thousands of cards.

## Requirements

- Price-only edits omit stock. Stock and availability edits compare the previously displayed quantity while holding the inventory item lock. Verify a price save after fulfillment preserves the latest quantity.

- The create form accepts up to 5,000 validated cards and creates a draft product. External collection selection uses the authenticated card-catalog collection endpoints under `/admin/card-catalog/collections`; the retired Card Collections product-creation page and endpoint are not used.
- The create form and `POST /admin/missing-lists` require a shipping profile (`shipping_profile_id`), which is linked to the product. Medusa rejects orders containing products whose profile does not match the chosen delivery option. Lists created before this need their profile set on the Medusa product page.
- The create endpoint accepts request bodies up to 2 MB; larger bodies remain rejected.
- The product manager exports a CSV containing each variant ID, card identity, section, type, price, quantity, and availability.
- CSV headers are matched case-insensitively and in any order. The create CSV requires `number,name,price,quantity`; the update CSV requires `variant_id,card_number,card_name,price,quantity,active`. Both accept optional `section` and `type` columns, which may be empty and are never imported.
- The create CSV template includes empty `section` and `type` columns. Lists created from a collection store each card's catalog section and type (rarity) in variant metadata (`card_section`, `card_type`) so the exported CSV includes them; CSV-created and older lists export them empty.
- Variants keep the card order given at creation (the catalog API order for collection lists, file order for CSV lists) via `variant_rank`; the manage page and exported CSV list cards in that order. Lists created before this have rank 0 for every variant and keep database order.
- After a collection is loaded on the create-from-collection page, administrators pick which cards become variants with an Include checkbox per card (plus "Include shown" / "Exclude shown" for the current search and view, and an "Included" view). Only included cards are sent; excluded cards are not validated. At least one card must be included.
- The same page exports a collection CSV `catalog_card_id,card_number,card_name,section,type,include,price,quantity,active` and imports it back before the product exists. Import requires `catalog_card_id,price,quantity,active`; `include` (default true), identity, section, and type columns are optional, and identity/section/type are never imported. Rows must reference cards of the loaded collection once; cards missing from the file are excluded. The created product stays linked to the AdonisJS collection and cards through `catalog_collection_id` and `catalog_card_id` metadata.
- The Manage cards page has a Card images section: administrators upload many image files at once (PNG, JPEG, WebP, AVIF; choosing more files adds to the set, and any image can be removed), then assign each image to a card by typing or picking its card number (matched case-insensitively; file names are never used). Images with no card or an unknown number are skipped on save. A number shared by several cards (catalog lists can repeat a number across sections) matches none of them and shows "Several cards have this number", so an image is never saved on the wrong card; such cards cannot get images from this section yet. Each card with assigned images lists them (plus its current thumbnail as "Keep current" when it has one) and the administrator picks the thumbnail; the first assigned image is the default. Saving uploads the assigned files, adds them to the product's images, links each card's images to its variant, and sets the chosen variant thumbnails, which the storefront, cart and checkout show. If a step fails, earlier steps stay saved and the admin is told to reload before retrying, to avoid duplicates.
- The Manage cards page shows a read-only Reserved column per card: units held by placed orders not yet fulfilled (the location level's `reserved_quantity`). The storefront sells quantity minus reserved.
- The admin order page shows a "Missing-list cards" widget listing each missing-list line item's card number and name (from the variant's `card_number`/`card_name` metadata), list, and quantity, because the built-in summary shows only the catalog-ID option value. Orders without such items show no widget.
- Import accepts a complete CSV matching every product variant once; invalid or incomplete files do not change the draft.
- Imported values are reviewed in the product manager and saved through the existing update route.
- The update endpoint accepts request bodies up to 2 MB; larger bodies remain rejected.
- Authentication, validation, and stock-location checks remain enforced.
- The Missing lists page lists only missing-list products, filtered and paginated on the server with title search.
- Card editing uses a paginated table (50 rows) with search, an "All / Need attention / Available" view, and one summary of invalid cards instead of per-row alerts; inputs flag their own errors.
- The card table (create and Manage cards pages) shows each card's section and type and filters by them ("All sections" / "All types" plus each distinct value; blank and "-" values are not listed). Filters appear only when cards have values, so CSV-created lists show none. Filters combine with search and view, and bulk edits with no selection apply to the filtered rows.
- The card table (create and Manage cards pages) has row selection and a bulk-edit bar: set price, set quantity, make available or unavailable (and include/exclude on the create-from-collection page). Bulk edits apply to the selected cards, or to every card matching the current search and view when none are selected; results stay unsaved for review like manual edits.
- Several missing-list products may link to the same catalog collection, each with its own subset of cards (subsets may overlap); the storefront reads each product's own variants and uses the checklist only for order, section, and type.
- Collections are chosen from a searchable, paginated table in a focus modal; choosing one loads its cards.
- The create button states what is still missing; leaving a page with unsaved card edits asks for confirmation; creating navigates to the new list's manage page.
- Pages use Medusa admin sections and breadcrumbs.

## Acceptance and verification

- A large valid collection request within the configured limit reaches validation and creates a draft.
- Creating a list without a shipping profile is blocked in the form and rejected by the API; a created list shows the chosen profile on its Medusa product page and can be ordered with a delivery option of that profile.
- Requests over 2 MB are rejected by the JSON body parser.
- Existing authentication and card validation remain in place.
- Exported CSV can be re-imported without edits; duplicate, unknown, missing, or malformed variant rows are rejected.
- Imported quantity, price, and availability changes persist after save.
- After an order with a missing-list card is placed and before it is fulfilled, the Manage cards page shows that card's Reserved count increased while its quantity is unchanged.
- An order with missing-list cards shows their number, name, list, and quantity in the widget; other orders do not show it.
- Bulk images: upload several images, assign two to one card and one to another, leave one unassigned, type an unknown number on another and, on a catalog list with a repeated number, type that number (shows "Several cards have this number"); only assigned images save, after saving, each card's variant has the images linked and the chosen thumbnail, the storefront missing-list page and a new cart line show it, and "Keep current" leaves the thumbnail unchanged.
- A downloaded collection CSV re-imports unchanged; setting `include` to false or deleting rows leaves those cards out of the created product; unknown or duplicate card IDs and non-boolean `include`/`active` values are rejected.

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
- `GET /admin/missing-lists/:id` — includes each variant's `thumbnail`.
- `POST /admin/missing-lists/:id`
- Stock Medusa routes used by Card images: `POST /admin/uploads`, `GET`/`POST /admin/products/:id` (images), `POST /admin/products/:id/variants/:variant_id/images/batch`, `POST /admin/products/:id/variants/batch` (thumbnail).

## Related Files

- `apps/backend/src/api/admin/card-catalog/collections/route.ts`
- `apps/backend/src/api/admin/card-catalog/collections/[id]/route.ts`
- `apps/backend/src/api/middlewares.ts`
- `apps/backend/src/api/admin/missing-lists/route.ts`
- `apps/backend/src/api/admin/missing-lists/[id]/route.ts`
- `apps/backend/src/api/admin/missing-lists/validators.ts`
- `apps/backend/src/workflows/missing-list.ts`
- `apps/backend/src/admin/widgets/order-missing-list-cards.tsx`
- `apps/backend/src/admin/routes/missing-list/components/bulk-images.tsx`

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
