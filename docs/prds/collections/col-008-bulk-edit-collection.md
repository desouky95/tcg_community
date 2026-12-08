# COL-008: Bulk edit collection


## Outcome and scope

A version-checked batch succeeds atomically. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Plain lists parse as: missing `1,2(2),3` = cards 1, 2, 3 once each (no counts); collection `1,2,3,4(4)` = cards 1–4 held once; duplicates `1,2(10),4` = 1 and 4 offered once, 2 offered 10 times. Owned quantity = 1 album copy + offered copies, and a card listed only in duplicates counts as held.
- A cleared list (sent as `""`, read as `null` after the bodyparser) clears that list; an omitted list keeps the saved one. After saving, the fields reload the saved, normalized lists. Grid taps refresh the editor's cached lists and version.
- Plain-list saves send the collector progress version loaded by the editor. Stale saves retain local edits for review. Saving the active list preserves archived card quantities.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Writes lock the collection and reject a stale `expectedVersion` with 409 (`Collection changed; refresh and try again`); a missing collection returns 404.
- Below `lg` the edit page keeps a compact Tools button in the header and a sticky save bar above the mobile nav. The bar sits on `--mobile-nav-h`, the nav's measured height (including the safe area and wrapped labels), which `MobileNav` publishes on the root element. From `lg` the Save button stays in the header beside the same status and the tools sit in a sticky side panel. A successful save shows a confirmation toast.
- Save feedback is one localized toast: success, or a format hint for any failure except 409. A 409 shows only the conflict panel: a danger-toned alert with the latest missing, duplicates and collection lists, "Keep my edits" (adopts the latest versions so the next save goes through) and "Load latest lists" (drops local edits and fills the fields with the saved lists). Its strings live in the `collection` locale namespace. `useUpdateUserChecklist` shows no messages of its own and sets `meta.quietErrors`, which the app-wide mutation error toast respects.
- The save status reads "Unsaved changes" while edits are pending, "Nothing saved yet" when the collection has no saved version, and "All changes saved" otherwise. It shows in the mobile save bar and beside the desktop Save button.
- Each list field has a localized "e.g." placeholder and a hint. The collection hint states that a count like 4(4) is read once and extra copies belong in Duplicates.
- The three list fields are always left-to-right (`dir="ltr"`), so numbers and `22(2)` counts keep their order in Arabic.
- Removing the collection from the tools panel drops unsaved edits and reloads the fields (`CollectionControls` `onRemoved`).
- With unsaved edits, reload or tab close shows the browser's leave prompt, and in-app link clicks (including the back button, which links to `/collection/:id`, and the mobile nav) open a "Leave without saving?" dialog. The browser back gesture is not guarded while the app uses `BrowserRouter`.
- The layout breakpoint is read from the browser on first render, so phones never flash the desktop layout. The loading skeleton uses the same header, form and desktop side-panel frame as the loaded page.
- The back button is the shared outline `IconButton` (44px); its arrow mirrors in Arabic, nudges toward "back" on hover in either direction, and stays still under reduced motion.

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
- apps/api/app/controllers/user_checklists_controller.ts
- apps/api/app/validators/user_checklist.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/pages/Collection/collection.tracker.tsx
- apps/web/src/components/collections/CollectionControls.tsx
- apps/web/src/components/MobileNav.tsx
- apps/web/src/components/common/BackButton.tsx
- packages/locale/src/locales/en/collection.json
- packages/locale/src/locales/ar/collection.json
- packages/locale/src/locales/en/common.json
- packages/locale/src/locales/ar/common.json
- packages/react-query/src/hooks.ts
- apps/web/src/App.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
