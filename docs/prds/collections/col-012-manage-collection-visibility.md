# COL-012: Manage collection visibility


## Outcome and scope

Public, unlisted, or private visibility is enforced consistently. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.
- Visibility changes read the locked `UserChecklist` model's camelCase fields (`checklistId`, `shareToken`); an unlisted collection keeps its existing share token.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Writes lock the collection and reject a stale `expectedVersion` with 409 (`Collection changed; refresh and try again`); a missing collection returns 404.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: Public route exists; visibility controls are incomplete. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/web collection edit page (`CollectionEdit.tsx` → `CollectionControls` visibility select)

## Backend API Route Used
- PUT /api/v1/user-checklists/:id/visibility

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/components/collections/CollectionControls.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
