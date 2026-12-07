# COL-007: Track wanted or missing cards


## Outcome and scope

Wanted state becomes available to matching. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Nothing is added to the wanted list automatically unless the collector leaves `user_checklists.auto_wanted` on (default on; migration `1793800000000_enable_auto_wanted_by_default` turned it on for every existing collection, and its rollback restores only the `false` default) with the "Add cards to my wanted list automatically" checkbox in the edit page's collection controls (`PUT /user-checklists/:id/settings`). With it on, a quick tap down to 0 marks the card wanted and an import row with Hold 0 and an empty Wanted cell marks the card wanted. With it off, those leave the wanted list untouched. Either way, holding a copy clears wanted: a quick tap that leaves 1+ copies, or an import row with Hold 1+ and an empty Wanted cell, removes the card from the wanted list (an explicit Wanted value in the import still wins).
- In entry saves, `wanted` is optional: omitted (with no `wantedQuantity`) keeps the saved wanted count; `wanted: true` keeps the saved count or sets 1 if none; an explicit `wantedQuantity` replaces it.
- Public and shared views read missing and duplicate counts from `missing_list` / `duplicates_list`; details and export read wanted counts from `missing_list`. Saves also persist per-card `wanted_quantity`.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: Existing user checklist update. This pointer is not a fresh implementation audit.

## UI Page Used
- N/A — no dedicated UI page

## Backend API Route Used
- N/A — no HTTP route

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/pages/Collection/collection.tracker.tsx
- apps/web/src/components/collections/CollectionControls.tsx
- apps/api/app/validators/collection.ts
- apps/api/database/migrations/1793700000000_add_collection_tracking_settings.ts
- apps/api/database/migrations/1793800000000_enable_auto_wanted_by_default.ts

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
