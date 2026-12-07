# COL-010: Commit collection import


## Outcome and scope

Valid import rows commit with a summary and audit reference. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Commit rechecks the reviewed checklist revision and collector progress version while holding the checklist lock. A stale preview returns HTTP 409 and must be recreated.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Writes lock the collection and reject a stale `expectedVersion` with 409 (`Collection changed; refresh and try again`); a missing collection returns 404.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

The collection editor submits the previewed workbook to the commit route.

## UI Page Used
- Collection editor

## Backend API Route Used
- `POST /api/v1/user-checklists/:id/import/commit`
- `POST /api/v1/user-checklists/:id/import` remains a compatibility alias. The old checklist-level import route has been removed.

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
