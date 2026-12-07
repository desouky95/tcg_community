# COL-003: View own collection


## Outcome and scope

The owner sees editable card states. This is an established capability; preserve current collection and checklist behavior rather than redesign it.

## Requirements

- Checklist progress counts active base cards. Variants remain individually trackable and their quantities do not change base-card completion.

- Referenced application configuration reads root `.env` names directly: `API_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- The shared collection service rejects entry updates when the collection has no owner or checklist.

- Return the owner's collection version, visibility, and per-card quantities through the owner-authorized details endpoint.
- Authorize access according to the actor and resource visibility; private data is visible only to permitted users.
- Present the relevant result and actionable loading, empty, validation and failure states in the owning client.
- Persist changes through the owning backend; reject invalid or unauthorized requests without partial effects.
- Preserve existing behavior and contracts where this capability is already implemented; reconcile any discrepancy with repository evidence before changing it.
- The web card index shows # / Card (name with type · section) / Mine (Owned ×N with spares, or Missing; shown once the signed-in user has started the checklist, whatever their role) / Wanted / Held / Offered community counts, the collection header follows the active theme, and free-text search combines with the personal show filter below. Sortable headers show the active direction (up/down arrow, dimmed both-way arrow when unsorted) on 44px targets. A sticky search bar carries a live (`aria-live`) card count. Below `md` the Wanted/Held/Offered columns collapse into one line under each card name, so the table fits the screen without sideways scrolling. With no matches, the empty state repeats the search text and offers "Show all cards" (clears search and sorting).
- The search and filter toolbar stays sticky at every width. From `lg` up the page is the only scroll area: the card table does not scroll on its own, its header pins directly under the toolbar, and the header's top corners are square while pinned and rounded otherwise. Rows keep mounting in batches as the page scrolls.
- Sorting or searching keeps the current rows on screen (marked `aria-busy`) until the new rows arrive, so focus and scroll position survive; the loading skeleton shows only on first load. The table and the empty state never show together.
- Collectors who track the checklist see a progress block above the community strip: "X of N owned", a progress bar (lime when complete), and missing and spare counts. Counts come from each card's `userCard` in the unfiltered card list (owned = quantity > 0, spares = duplicates > 0), so they match the filter results and stay fixed while searching.
- A single-select show filter (All · Owned · Missing · Spares, each with its count) sits beside search, is kept in the URL as `?show=`, and narrows the loaded rows client-side. Empty filters explain themselves (every card owned, nothing owned yet with an Edit link, no spares yet); "Show all cards" clears search, sorting, and the filter.
- The card response's `meta.tracking` says whether the signed-in collector has started the checklist. For a started collection, a base card with no per-card row takes its `userCard` quantities from the collection's text lists (the same fallback the details endpoint uses, shared as `cardQuantities`), so collections saved before per-card rows existed show their real progress.
- Collectors who have not started the checklist (`meta.tracking` false) see a Start tracking action (`POST /user-checklists/:id/start`) instead of the progress block; the Mine column and show filter stay hidden and Edit becomes secondary. Every role, admins included, gets its own quantities and progress for collections it has started.
- The community strip (Cards / Wanted / Held / Offered) uses the table's column vocabulary. Its Wanted / Held / Offered are SQL sums of the base cards' `need_count` / `hold_count` / `offer_count`, returned by `GET /checklists/:id` without loading the cards.
- Signed-in collectors can browse non-archived checklist cards before starting a collection. Any personal quantities in the response belong to the signed-in collector.
- Search matches card number, name, type, or section. A failed card request shows a retry action.
- The breadcrumb starts at the workspace catalogue (`/dashboard`) and links to the checklist's available category and subcategory pages. It omits missing or duplicate steps and marks the collection as the current page. The missing-collection action also returns to the workspace catalogue.
- The collection page localizes controls, summaries, card table labels, counts, and feedback in English and Arabic. Catalogue names, imported card metadata, and printed card numbers display the supplied data.
- The card table and its scroll area follow the active language direction. The card number starts on the right in Arabic and on the left in English.

## Acceptance and verification

- Build maintenance: The shared Card contract includes the optional userCard relation returned for collector card rows, preserving the existing ownership display. Verified by the collector production build; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.
- Verify that a collector without a collection can read and search its cards while another collector owns a copy. Verify that only the owner sees that copy's quantity.
- Verify category and subcategory links on a narrow screen, including a checklist assigned directly to a root category.
- Verify a regional Arabic locale uses right-to-left layout and localized search, singular card count, and retry text.
- Verify the first column position and the initial horizontal scroll position in Arabic and English.

Existing evidence pointer: apps/api UserChecklistsController.show. This pointer is not a fresh implementation audit.

## UI Page Used
- `/collection/:id`

## Backend API Route Used
- `GET /api/v1/checklists/:id?expand=category,category.parent,subcategory`
- `GET /api/v1/checklists/:id/cards`
- `POST /api/v1/user-checklists/:id/start`

## Related Files
- apps/web/src/pages/Collection/collection.table.tsx
- packages/api-contracts/src/types.ts
- apps/api/start/routes/v1/users.routes.ts
- apps/api/app/controllers/collection_progress_controller.ts
- apps/api/app/services/collection_progress_service.ts
- apps/web/src/pages/CollectionEdit.tsx
- apps/web/src/pages/Collection/Collection.tsx
- apps/web/src/pages/Dashboard/Dashboard.tsx
- apps/web/src/pages/Collection/Collection.test.tsx
- apps/web/src/lib/i18n.ts
- apps/web/src/pages/Collection/collection.hook.tsx
- apps/web/src/pages/Collection/collection.api.ts
- packages/locale/src/locales/en/collection.json
- packages/locale/src/locales/ar/collection.json
- packages/react-query/src/hooks.ts
- apps/api/app/services/checklist_service.ts
- apps/api/app/services/card_service.ts
- apps/api/app/services/filtering_service.ts
- apps/api/app/controllers/cards_controller.ts
- apps/api/tests/functional/card_variants.spec.ts
- apps/api/app/models/checklist.ts

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
