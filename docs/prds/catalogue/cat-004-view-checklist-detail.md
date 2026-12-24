# CAT-004: View checklist detail


## Outcome and scope

Checklist metadata and cards are returned. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

Checklist details never include collectors’ private collection rows.

## Requirements

- Archived cards and variants whose base is archived stay out of active catalogue and export results. Checklist downloads include only active base cards.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- `/collection/:id` is public. `GET /api/v1/checklists/:id`, `/:id/cover` and `/:id/cards` accept guests; guests get only published checklists and no personal quantities. Guests see the card index and a "Sign in to track" button that returns them to the page after login, and no download, edit or share actions. The download stays authenticated.
- The Collector Disk card index shows non-archived checklist cards to signed-in collectors before they start a collection. The separate card response can include personal quantities scoped to the requesting collector.
- The Collector Disk card index mounts rows in batches of 100 as the reader scrolls, and the table body re-renders only when server rows or language change, so typing in search stays responsive on large checklists. `aria-rowcount` and `aria-rowindex` expose the full row count while rows are still unmounted.
- The Collector Disk breadcrumb starts at the workspace home catalogue (`/`) and uses expanded category, parent, and subcategory data to link to the home catalogue filtered by that category (`/?category=<slug>`). The missing-checklist action also returns to `/`.
- The authenticated checklist download serves an XLSX of the ordered base cards in the collection export layout, with empty Hold, Offer and Wanted quantity columns. The saved object key hashes the title, cards and columns, so a column change produces a new workbook. With Spaces enabled, it reads the private object for the current export contents and saves missing workbooks. If object storage is unavailable, the API generates and sends the workbook directly.

## Acceptance and verification

- Build maintenance: Typed checklist fallback fixtures include slugs, aggregate counts, and ordered card rows. Verified by the collector production build; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/api ChecklistsController.show. This pointer is not a fresh implementation audit.

- Checklist detail expansion does not serialize user collection records.
- Verify that a checklist without a saved export downloads successfully and that a download after an admin card change contains the updated rows. Verify that an unavailable Spaces endpoint still allows the authenticated download.

## UI Page Used
- `/collection/:id`

## Backend API Route Used
- `GET /api/v1/checklists/:id`
- `GET /api/v1/checklists/:id?expand=category,category.parent,subcategory` (Collector Disk breadcrumb)
- `GET /api/v1/checklists/:id/cards`
- `GET /api/v1/checklists/:id/download` (authenticated)
- `GET /api/v1/checklists/:id/cover`

## Related Files
- packages/api-contracts/src/types.ts
- apps/web/src/providers/ApiHooksProvider.tsx
- apps/web/src/lib/mockData.ts
- apps/api/start/routes/v1/checklists.routes.ts
- apps/api/app/controllers/checklists_controller.ts
- apps/api/app/services/checklist_service.ts
- apps/api/config/drive.ts
- apps/api/start/env.ts
- apps/api/app/controllers/cards_controller.ts
- apps/api/app/middleware/silent_auth_middleware.ts
- apps/api/app/services/card_service.ts
- apps/web/src/pages/Collection/Collection.tsx
- apps/web/src/pages/Collection/collection.api.ts
- apps/web/src/pages/Collection/collection.hook.tsx
- apps/web/src/App.tsx
- packages/locale/src/locales/en/collection.json
- packages/locale/src/locales/ar/collection.json
- apps/web/src/pages/Dashboard/Dashboard.tsx
- apps/public-web/app/(shared-layout)/checklists/page.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
