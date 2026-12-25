# COL-002: View collection dashboard


## Outcome and scope

Collection progress summaries are shown. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Dashboard completion counts active base cards only. Archived cards and variants do not change the active base-card completion ratio.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- The workspace account drawer shows all its labels in English and Arabic.
- The workspace account drawer links signed-in users and guests to the Next Pull store at `VITE_PUBLIC_WEB_URL`.

## Acceptance and verification

- Verify collection progress text and icons meet 4.5:1 in light and dark (text uses `brand-ink`, never the navy `primary` fills).
- The workspace header scrolls with the page (`relative`, not sticky). Page elements that offset for it now stick at the top: the catalogue search bar (`top-0`), the profile side card (`top-6`), and account-settings anchors (`scroll-mt-6`). Verified by typecheck; not checked in a browser.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Collection progress summaries live on the dedicated `/my-collections` page (apps/web/src/pages/MyCollections.tsx), linked from the workspace navigation and the catalogue home. The home page (`/`) is the catalogue only.

## UI Page Used
- `apps/web` `/my-collections` — My collections (progress per collection)

## Backend API Route Used
- `GET /api/v1/account/collections`

## Related Files
- apps/api/start/routes/v1/account.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/pages/MyCollections.tsx
- apps/web/src/pages/Dashboard/Dashboard.tsx
- apps/web/src/components/Header.tsx
- apps/web/src/components/MobileNav.tsx
- apps/web/src/components/UserDrawer.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
