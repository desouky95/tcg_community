# CAT-012: Edit checklist


## Outcome and scope

Checklist metadata and version are updated. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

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
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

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
- `apps/web/src/components/molecules/CollectionEditForm/CollectionEditForm.tsx`
- `apps/web/src/components/molecules/CollectionEditForm/CollectionEditForm.hook.ts`
- `apps/web/src/pages/admin/AdminCollections/AdminCollections.tsx`
- `packages/locale/src/locales/en/common.json`
- `packages/locale/src/locales/ar/common.json`

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
