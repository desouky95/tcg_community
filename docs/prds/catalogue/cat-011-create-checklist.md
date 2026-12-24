# CAT-011: Create checklist


## Outcome and scope

A checklist is created under an authorized category. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- When provided, an XLSX or XLS workbook is validated before the checklist is created. Card-number cells preserve displayed values such as leading zeros.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- The cover image is saved on the API's default drive disk under `checklist-covers/<file name>`: the app's `storage/` folder with `API_DRIVE_DISK=fs`, the private Spaces bucket with `API_DRIVE_DISK=spaces`. The database keeps the bare file name, so existing `fs` covers keep working. `GET /api/v1/checklists/:id/cover` streams it from that disk.
- After the checklist and its imported cards commit, save the downloadable XLSX to private Spaces storage when enabled.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- The create and edit checklist forms share one validation schema and one set of fields (spreadsheet drop, cover image, details). Every details field, including Year, shows its validation error.

## Acceptance and verification

- Build maintenance: The checklist creation form builds without development-only form debug panels. The category selector forwards its focus ref to the select trigger. Verified by the collector production build; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/api ChecklistsController.store. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- `POST /api/v1/checklists`

## Related Files
- apps/web/src/components/molecules/CollectionForms.cover.test.tsx
- apps/web/src/components/patterns/CategoriesSelect.tsx
- apps/web/src/components/molecules/CollectionAddForm/CollectionAddForm.tsx
- apps/api/start/routes/v1/checklists.routes.ts
- apps/api/app/controllers/checklists_controller.ts
- apps/api/app/services/checklist_service.ts
- apps/web/src/pages/Checklists.tsx
- apps/public-web/app/(shared-layout)/checklists/page.tsx
- apps/api/app/services/checklist_cover_storage.ts
- apps/api/tests/functional/checklist_covers.spec.ts
- `apps/web/src/components/molecules/CollectionFormFields.tsx`
- `apps/web/src/components/molecules/collectionFormSchema.ts`
- `apps/web/src/components/molecules/CollectionAddForm/CollectionAddForm.hook.ts`

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
