# COL-013: Reset or remove collection


## Outcome and scope

A confirmed reset removes active progress while preserving audit obligations. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Writes lock the collection and reject a stale `expectedVersion` with 409 (`Collection changed; refresh and try again`); a missing collection returns 404.
- Remove sits in a danger-styled section of the collection controls: it explains what is deleted and that it cannot be undone, and the danger-toned button enables only after typing RESET. Controls text is localized and the controls render inside the parent surface instead of a nested card. After a removal the controls call `onRemoved`; the edit page uses it to drop unsaved list edits and reload the fields.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: No current implementation. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/components/collections/CollectionControls.tsx
- apps/web/src/components/collections/CollectionControls.test.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
