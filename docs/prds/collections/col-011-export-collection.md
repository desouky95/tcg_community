# COL-011: Export collection


## Outcome and scope

The owner downloads a versioned export. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Personal collection workbooks include quantities for active base cards. Hold is the album copy (0 or 1); Offer is the spare copies; Wanted quantity is 0 or 1. Archived quantities are retained in the collection.
- The collection page's Download action serves this export once the user tracks the checklist (see COL-003).

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: `CollectionProgressController.export`, called from the collection page download. This pointer is not a fresh implementation audit.

## UI Page Used
- `/collection/:id` (Download my collection, while tracking)

## Backend API Route Used
- `GET /api/v1/user-checklists/:id/export`

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/pages/Collection/collection.hook.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
