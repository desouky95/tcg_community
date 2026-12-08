# COL-005: Update card ownership


## Outcome and scope

Owned quantity changes atomically. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Quick-tap saves send `wanted: false` whenever the card is left with 1+ copies, and `wanted: true` at 0 only when the collection's auto-wanted setting is on (COL-007); the tracker reads it with the version from `/details`.
- Grid taps: each tap adds one copy; the first is held, the rest are offered (1 tap = hold 1, 2 taps = hold 1 + offer 1, 3 taps = hold 1 + offer 2). The collected list stores held cards without counts.
- Every save recomputes the checklist's anonymous wanted/held/offered card totals from all collections (any visibility) of active, unblocked users. The hourly `CalcChecklist` job applies the same rule through `recomputeCollectionCounts`.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/web/src/pages/CollectionEdit.tsx. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/api/app/jobs/calc_checklist.ts
- apps/web/src/pages/Collection/collection.tracker.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
