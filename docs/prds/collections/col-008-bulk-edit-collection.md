# COL-008: Bulk edit collection


## Outcome and scope

A version-checked batch succeeds atomically. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Plain-list saves send the collector progress version loaded by the editor. Stale saves retain local edits for review. Saving the active list preserves archived card quantities.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Writes lock the collection and reject a stale `expectedVersion` with 409 (`Collection changed; refresh and try again`); a missing collection returns 404.
- Below `lg` the edit page keeps a compact Tools button in the header and a sticky save bar above the mobile nav showing "Unsaved changes" or "All changes saved". From `lg` the Save button stays in the header and the tools sit in a sticky side panel. A successful save shows a confirmation toast.
- Save feedback is one localized toast: success, or a format hint for any failure except 409. A 409 shows only the conflict panel. `useUpdateUserChecklist` shows no messages of its own and sets `meta.quietErrors`, which the app-wide mutation error toast respects.
- With unsaved edits, reload or tab close shows the browser's leave prompt, and in-app link clicks (including the back button, which links to `/collection/:id`, and the mobile nav) open a "Leave without saving?" dialog. The browser back gesture is not guarded while the app uses `BrowserRouter`.
- The layout breakpoint is read from the browser on first render, so phones never flash the desktop layout.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: Current UI batches changes without explicit version contract. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- packages/locale/src/locales/en/common.json
- packages/locale/src/locales/ar/common.json
- packages/react-query/src/hooks.ts
- apps/web/src/App.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
