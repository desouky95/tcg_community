# COL-012: Manage collection visibility


## Outcome and scope

Tracked collections are public. Collectors no longer choose a per-collection visibility; the account-level "show collection" privacy preference still hides every collection of that collector.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.
- `user_checklists.visibility` defaults to `public`; migration `1793600000000_make_collections_public` moved every existing collection to public and cleared unlisted share tokens. Its rollback restores only the old `private` default.
- The web client has no visibility picker. The edit page's collection controls show the public link `/collectors/:userId/collections/:id`, and the collection page's Share action shares the same link (COL-003).
- The visibility endpoint and unlisted share route stay for API compatibility, but no client calls them. Visibility changes read the locked `UserChecklist` model's camelCase fields (`checklistId`, `shareToken`); an unlisted collection keeps its existing share token.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- Writes lock the collection and reject a stale `expectedVersion` with 409 (`Collection changed; refresh and try again`); a missing collection returns 404.
- The share menu loads `GET /user-checklists/:id/settings` when opened and, on Share, saves the chosen sections and missing mode with `PUT /user-checklists/:id/settings` before copying or sharing the plain public link (no query string). A failed save shows an error and shares nothing. Settings do not use or bump the collection `version`.
- The edit page's collection controls use the same share menu as the collection page (COL-003, COL-004) instead of showing a raw public link.

## Acceptance and verification

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: Public route exists; per-collection visibility controls were removed from the web client. This pointer is not a fresh implementation audit.

## UI Page Used
- apps/web collection edit page (`CollectionEdit.tsx` → `CollectionControls` public link)
- `/collection/:id` Share action

## Backend API Route Used
- PUT /api/v1/user-checklists/:id/visibility (kept, unused by clients)
- GET /api/v1/users/:userId/collections/:checklistId (public view behind the shared link)
- GET, PUT /api/v1/user-checklists/:id/settings (share sections, missing mode, auto-wanted)

## Related Files
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/components/collections/CollectionControls.tsx
- apps/web/src/components/collections/CollectionControls.test.tsx
- apps/web/src/pages/Collection/Collection.tsx
- apps/api/database/migrations/1793600000000_make_collections_public.ts
- apps/api/tests/functional/collection_progress.spec.ts
- apps/web/src/components/collections/ShareCollectionMenu.tsx
- apps/api/app/validators/collection.ts
- apps/api/app/models/user_checklist.ts
- apps/api/database/migrations/1793700000000_add_collection_tracking_settings.ts

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
