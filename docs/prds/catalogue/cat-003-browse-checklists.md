# CAT-003: Browse checklists


## Outcome and scope

Published checklists can be paged and filtered. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- `GET /api/v1/checklists` and the Collector Disk catalogue pages `/`, `/dashboard` and `/checklists` are public. Guests see only published checklists on published shelves, the same as signed-in collectors.

## Acceptance and verification

- Collector home (`/`): search, category, sort, type and year range stay in the URL (`?q=`, `?category=`, `?sort=`, `?type=`, `?year_from=`, `?year_to=`) with history replace, so a shared or reloaded link shows the same results. The category slug matches a checklist's category, its parent, or its subcategory. Results load 24 at a time through `useChecklistPages` (`GET /checklists?page=`); the next page loads as the Load more button nears the viewport, and the button stays for keyboard users. The heading count is the server total, formatted for the active language. Previous results stay on screen, dimmed, while a new search or filter loads, with a thin progress line and a polite live-region announcement.
- Sort and filter (`CatalogueFilters`): sort (newest, name, year either way, most cards), type (all, card sets, sticker sets), year range (the range cannot invert) and category. Changes are a draft until the collector presses Apply, so several options change in one URL update; Reset clears every filter, category included, and applies at once (closing the mobile sheet). Category has its own search (a matching subcategory shows under its parent) and previews 8 parents with "Show all", always keeping the selected one. On desktop (`lg`+) the panel is a sidebar pinned beside the results, sized to the viewport, where only the category list scrolls; once the search bar pins it slides to the width of the results column (`motion-safe`). Below `lg` a Sort & filter button beside search, with an active-filter count, opens the same panel as a bottom sheet; the parent category chips stay in the bar and apply at once; while a parent with subcategories is chosen, a second chip row lists them for one-tap selection (tapping the active one returns to the parent), and the bar stays one row tall otherwise. Active chips scroll clear of the rows' edge fade.
- Grid columns are rem-based, so enlarged text reflows to fewer columns. Card and list tiles take translated labels (`ChecklistLabels`) for "Card set", "Sticker set" and "cards"; titles keep their own case, cards use the `lg` radius, and card bodies are top-aligned so a row's icons and titles line up. Filter chips use the `md` radius rather than pills, and the active-filter badge uses `primary` tokens. Shared `@tcg/ui-web` controls (`SearchBox`, `Select`, `ToggleGroup`, `Button`, `CountPill`, `Dialog`, `EmptyStatePanel`) carry the styling.
- `GET /checklists`: collectors see only published checklists whose category, parent category and subcategory (if any) are published; admins see every status. Optional `sort` (newest, name, year_desc, year_asc, cards; anything else falls back to newest), `type` (card, sticker), `year_from` and `year_to` are allowlisted and validated server-side. Without `page` the endpoint stays unpaged for admin screens (marked `shortcut:` in the controller). Verified by typecheck and in the browser (desktop, 1024px, mobile, Arabic RTL, 200% text) against 2,153 seeded checklists; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.

Existing evidence pointer: apps/api ChecklistsController.index. This pointer is not a fresh implementation audit.

## UI Page Used
- `apps/web` `/` and `/dashboard` — public catalogue home (search, category chips, grid/list); the My collections link shows only to signed-in collectors
- `apps/web` `/checklists` — public catalogue page

## Backend API Route Used
- `GET /api/v1/checklists`
- `GET /api/v1/categories`

## Related Files
- apps/api/start/routes/v1/checklists.routes.ts
- apps/api/app/controllers/checklists_controller.ts
- apps/web/src/pages/Checklists.tsx
- apps/web/src/App.tsx
- apps/web/src/pages/Dashboard/Dashboard.tsx
- apps/web/src/pages/Dashboard/dashboard.hook.ts
- apps/web/src/pages/Dashboard/CatalogueFilters.tsx
- packages/ui-web/src/components/patterns/checklist-card/index.tsx
- packages/ui-web/src/components/patterns/checklist-list-item/index.tsx
- packages/ui-web/src/components/patterns/view-toggle/index.tsx
- packages/ui-web/src/components/patterns/types.ts
- packages/react-query/src/hooks.ts
- packages/api-contracts/src/types.ts
- packages/locale/src/locales/en/common.json
- packages/locale/src/locales/ar/common.json
- apps/public-web/app/(shared-layout)/checklists/page.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
