# CAT-012: Edit checklist


## Outcome and scope

Checklist metadata and version are updated. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- The cover image is saved and replaced on the API's default drive disk under `checklist-covers/<file name>`: the app's `storage/` folder with `API_DRIVE_DISK=fs`, the private Spaces bucket with `API_DRIVE_DISK=spaces`. The database keeps the bare file name, so existing `fs` covers keep working. Replacing it deletes the previous file from the same disk. `GET /api/v1/checklists/:id/cover` streams it from that disk.

- Checklist edits require the reviewed revision. A stale edit preserves the workbook and form inputs for review.
- An XLSX or XLS upload merges card rows by printed number by default. Full checklist replacement archives omitted base cards, and variant replacement applies only to bases named in the workbook. Existing card IDs and collector quantities survive archival and restoration. Commerce-enabled checklists reject card removals. Substantive card-title changes require administrator confirmation.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Load checklist rows in the Cards tab through the dedicated cards API for administrators.
- The administrator card list includes archived rows and omits collectors' personal card data.
- Preload the current category for edit defaults and map a selected subcategory to both parent and subcategory IDs.
- Allow authenticated `admin` and `super_admin` roles to update checklist details.
- Saving a `draft` checklist (for example one created by the scraper) publishes it: the checklist and its draft cards become `published` in the same transaction. Published checklists keep their status.
- `admin` and `super_admin` can unpublish a published checklist from the edit form (`POST /checklists/:id/unpublish` with `expectedChecklistVersion`). It and its published cards return to `draft` in one transaction; a stale version or non-published checklist returns 409. Saving the form publishes it again.
- After the edit commits, ensure the XLSX for the current title and base cards exists in private Spaces storage when enabled. Storage errors are logged and the next download can retry saving the workbook.
- Show both the parent category and selected subcategory in the admin collections list.
- The edit page has a Card images tab: one image per live card (variants included), the only source of card and sticker images for the storefront. Administrators search the cards grid by number or name. The grid shows 60 cards at a time, with a count and a Show more button. Removing an image asks for confirmation in a dialog and blocks a second click. Bulk upload takes many JPEG, PNG or WebP files (up to 5 MB each). A file whose name without its extension matches exactly one card number (case and surrounding spaces ignored) is linked automatically. A number shared by several cards links nothing. Each pending image has a searchable card picker (number, name, variant, section) to set or change its card. The tab warns when two images point at one card or an upload replaces an existing image. Saving uploads the linked images four at a time with progress. Progress is announced to screen readers. While uploading, picking, re-linking and discarding are disabled. Failed images stay in the list, marked "Upload failed" with an icon and text, for retry.
- Card images are stored on the API's default drive disk (`API_DRIVE_DISK`: local `storage/` or private Spaces) under server-made keys `card-images/<checklistId>/<cardId>-<uuid>.<ext>`. Replacing or removing an image deletes the old object. The public URL `/api/v1/cards/:id/image?v=<uuid>` streams the file with a one-year immutable cache, and the version changes on every upload. Adding `&w=320` (the card's `thumbnailUrl`) serves a 320px WebP thumbnail, made with `sharp` on first request and stored beside the original as `<key>-w320.webp`; replacing or removing the image deletes it too. Any other `w` serves the original, and a failed resize logs an error and serves the original with `Cache-Control: no-store`, so the thumbnail URL is retried later.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- The Card images Save button stays disabled while two pending images point at one card, so uploads never race for the same card.
- The Cards tab keys rows by card id, so repeated printed numbers (variants, sections) render every row. Its headers are translated and rows show no navigation arrow.
- The edit form submit reads "Publish Checklist" for drafts and "Save Changes" for published checklists. Form errors use the danger status color. The tab bar sticks below the admin header.

## Acceptance and verification

- Verify upload field text and icons meet 4.5:1 in light and dark (text uses `brand-ink`, never the navy `primary` fills).
- In Checklists, check a populated table at phone width in English and Arabic. Vertical swipes over rows scroll the page. Horizontal swipes reveal the remaining columns from the correct starting edge. Empty and error messages fit the page width and are visible immediately.

- Build maintenance: The edit form omits development-only form debug panels; existing cover fixtures include the required checklist slug and aggregate counts. Verified by the collector production build; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/api ChecklistsController.update. This pointer is not a fresh implementation audit.

## UI Page Used

- `apps/web` `/admin/collections`
- `apps/web/src/components/molecules/CollectionEditForm/CollectionEditForm.tsx`
- `/admin/collections/:id/edit`

## Backend API Route Used
- `GET /api/v1/checklists/:id?expand=category,subcategory`
- `GET /api/v1/checklists` (admin collections list, including category and subcategory)
- `GET /api/v1/checklists/:id/cards` (admin catalogue view)
- `PUT /api/v1/checklists/:id`
- `POST /api/v1/checklists/:id/unpublish`
- `GET /api/v1/admin/checklists/:id/card-images` (admin; live cards with `imageUrl`)
- `POST /api/v1/admin/checklists/:id/cards/:cardId/image` (admin; multipart `image`)
- `DELETE /api/v1/admin/checklists/:id/cards/:cardId/image` (admin)
- `GET /api/v1/cards/:id/image` (public image stream; `w=320` for the thumbnail)

## Related Files
- apps/web/src/components/patterns/CategoriesSelect.tsx
- apps/web/src/components/molecules/CollectionForms.cover.test.tsx
- `apps/api/start/routes/v1/checklists.routes.ts`
- `apps/api/start/routes/v1/admin.routes.ts`
- `apps/api/app/middleware/admin_middleware.ts`
- `apps/api/app/controllers/checklists_controller.ts`
- `apps/api/app/services/checklist_service.ts`
- `apps/api/app/transformers/checklist_transformer.ts`
- `apps/api/app/controllers/cards_controller.ts`
- `apps/api/app/services/card_service.ts`
- `apps/api/app/models/card.ts`
- `apps/web/src/components/checklists/CollectionCardsTable.tsx`
- `apps/web/src/components/checklists/CardImagesPanel.tsx`
- `apps/api/app/controllers/card_images_controller.ts`
- `apps/api/app/services/card_image_storage.ts`
- `apps/api/database/migrations/1794300000000_add_card_image_path.ts`
- `apps/api/database/seeders/card_image_seeder.ts` (dev-only test data)
- `apps/api/config/drive.ts`
- `packages/api-contracts/src/client.ts`
- `packages/api-contracts/src/types.ts`
- `apps/web/src/components/molecules/CollectionEditForm/CollectionEditForm.tsx`
- `apps/web/src/components/molecules/CollectionEditForm/CollectionEditForm.hook.ts`
- `apps/web/src/pages/admin/AdminCollections/AdminCollections.tsx`
- `packages/locale/src/locales/en/common.json`
- `packages/locale/src/locales/ar/common.json`
- `apps/api/app/services/checklist_cover_storage.ts`
- `apps/api/tests/functional/checklist_covers.spec.ts`
- `apps/web/src/components/molecules/CollectionFormFields.tsx`
- `apps/web/src/components/molecules/collectionFormSchema.ts`

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
