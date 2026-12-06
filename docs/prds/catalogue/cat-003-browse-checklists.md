# CAT-003: Browse checklists


## Outcome and scope

Published checklists can be paged and filtered. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.

## Acceptance and verification

- Collector home (`/`): search text and category stay in the URL (`?q=`, `?category=`) with history replace, so a shared or reloaded link shows the same results. Previous results stay on screen while a new search or filter loads (`keepPreviousData` in `useChecklists`). Active subcategory and Clear text use `wax-ink` for dark-mode contrast. Category chips are at least 44px tall. `GET /checklists` is unpaged by design until the catalogue grows (marked `shortcut:` in the controller). Verified by typecheck; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/api ChecklistsController.index. This pointer is not a fresh implementation audit.

## UI Page Used
- `apps/web` `/` — catalogue home (search, category chips, grid/list)

## Backend API Route Used
- `GET /api/v1/checklists`
- `GET /api/v1/categories`

## Related Files
- apps/api/start/routes/v1/checklists.routes.ts
- apps/api/app/controllers/checklists_controller.ts
- apps/web/src/pages/Checklists.tsx
- apps/web/src/pages/Dashboard/Dashboard.tsx
- apps/web/src/pages/Dashboard/dashboard.hook.ts
- packages/react-query/src/hooks.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
