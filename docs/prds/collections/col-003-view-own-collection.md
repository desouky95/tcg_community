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
- The breadcrumb starts at the workspace home catalogue (`/`) and links each available category and subcategory to the home catalogue filtered by it (`/?category=<slug>`). It omits missing or duplicate steps and marks the collection as the current page. The missing-collection action also returns to `/`.
- The collection page localizes controls, summaries, card table labels, counts, and feedback in English and Arabic. Catalogue names, imported card metadata, and printed card numbers display the supplied data.
- The card table and its scroll area follow the active language direction. The card number starts on the right in Arabic and on the left in English.
- Tracking collectors get a view toggle in the toolbar, labelled by task: "Track" (the grid, which edits counts) and "Details" (the read-only table); icons show from `sm` up. With no stored choice, Grid is the default below `md` and Table from `md` up. In Grid the result count counts the base-card tiles shown (variants are hidden there). Grid groups the filtered base cards into collapsible panels, each header showing owned/total. "Group by" (Auto · Section · Type) picks the grouping; it sits in the toolbar while Track is active (on phones beside the result count) and is hidden in Details. Below `md` the toolbar is one pinned row: search (placeholder "Search"), the view toggle, and a Filter button that opens a bottom sheet holding Show and Group by; a lime dot on the button and a visible "· Missing"-style suffix on the result count line mark an active show filter. From `md` the whole toolbar is one sticky bar with every control inline. Group by buttons are 44px tall. Selected items in the view toggle, Show and Group by use the shared `ToggleGroup` selected state: a solid navy fill with paper text on light, paper fill with navy text on dark (about 14:1 or more against the group). It defaults to Section for sticker albums and Type for card sets (the checklist `type`); the collector's choice is remembered in `localStorage` per kind (`collection-group-by:sticker`, `collection-group-by:card`). Section and type treat empty and "-" as missing; missing values share an "Other" (section) or "Main set" (type) panel. Auto works in print order (`order`): a type averaging 4 or more cards per unbroken run is a set and gets its own panel (Topps inserts, Panini Coca-Cola, Extra and Update stickers); scattered types such as one foil or metal sticker per team stay with their neighbours and show as a tile badge; the set holding more than half the checklist (the main album) opens into its section panels; a set of 40 or more cards whose sections form blocks averaging 5 or more cards gets section sub-headings (a Topps base set by team). Grouping logic lives in `@tcg/ui-web/lib` (`card-grouping.ts`), shared with the storefront missing-list numbers view. Every card is a square `TrackerTile` (`@tcg/ui-web`) showing its number, name, and held count (owned + duplicates). When any card in the set has a Collector Disk image (`imageUrl` on `GET /checklists/:id/cards`, uploaded through CAT-012 Card images), every tile becomes a portrait 3:4 art tile, the same rule as the storefront album. Tiles load the card's `thumbnailUrl` (320px WebP), falling back to `imageUrl`. Missing cards show the art faded and greyscale behind a dark number chip. Held cards show full-colour art, a lime border and a lime number chip; the count badge and type tag get solid fills so they read over art. Cards without art keep the portrait shape with their number and name. A broken image URL falls back to the number face. The card name stays in the accessible label and shows as a hover title. Art grids use wider columns (5.25rem minimum on phones, 6rem from `sm`). Tap or Enter/Space adds one copy (0 → owned, then duplicates); long-press (450 ms), Backspace, Delete or "-" removes one, never below 0. Each tap shows one reused toast ("#n: x held") with an Undo button for 4 seconds; Undo reverses that tap. Counts update immediately and save in debounced batches through `PATCH /user-checklists/:id/entries` (version from the details endpoint, one 409 retry), with `offeredQuantity = quantity − 1` and `wanted = quantity === 0`. Pending taps are sent when the page unmounts, and on `pagehide` as a keepalive request. A failed save reverts the unsaved counts and shows an error toast; a successful save refreshes the card list. The progress block and show-filter counts use the tapped counts immediately. Tapped cards stay in place until search or the show filter changes, so a refresh never moves tiles under the finger. Collapsed sections stay collapsed; sections revealed later start open. Tiles render in batches of 240 as the page scrolls. Each count change is announced through a polite live region, and each held tile has a screen-reader-only remove-one button.
- Tracking collectors also get a Share action beside Download and Edit, on every width. It opens the native share sheet on touch devices and otherwise copies `/collectors/:userId/collections/:id` to the clipboard with a confirmation toast. Tracked collections are always public (see COL-012).
- The Download action reads "Download checklist" before tracking and serves the empty checklist workbook. Once tracking, it reads "Download my collection", saves pending tracker taps, then downloads the personal export (COL-011) as `<slug>-collection.xlsx`; failure shows a localized toast. Header actions show short labels (Download · Edit · Share) below `xl` and full labels from `xl`; the title column keeps at least 16rem beside them so it never squeezes.
- Share opens a menu (`ShareCollectionMenu`): checkboxes choose which lists the link includes (Missing and Spares, both on by default), then "Share my saved lists" or "Share with every unowned card as missing" builds the link (`?lists=…&missing=unowned`). The second option is disabled without Missing; both are disabled when no list is chosen.
- The Grid/Table choice is stored in `localStorage` (`collection-card-view`). Phones and desktop both reopen the stored view; with none stored, phones open on Grid and desktop on Table.
- A back-to-top button appears after about two screens of scrolling, above the mobile nav, and scrolls instantly when reduced motion is preferred.

## Acceptance and verification

- Build maintenance: The shared Card contract includes the optional userCard relation returned for collector card rows, preserving the existing ownership display. Verified by the collector production build; scenario tests were not run.

- The stated outcome succeeds for an eligible actor and is denied for unauthorized access.
- Verify input and failure handling and the existing behavior through focused backend and client tests appropriate to the scenario.
- Verify that a collector without a collection can read and search its cards while another collector owns a copy. Verify that only the owner sees that copy's quantity.
- Verify category and subcategory links on a narrow screen, including a checklist assigned directly to a root category.
- Verify a regional Arabic locale uses right-to-left layout and localized search, singular card count, and retry text.
- Verify the first column position and the initial horizontal scroll position in Arabic and English.
- On a collection with card images, verify art tiles on phone and desktop: missing cards faded, held cards in full colour with a lime chip, cards without art still portrait with number and name, and tapping or Delete changing the state.
- On a phone with no stored view, verify the grid opens by default; after choosing Table, verify a reload reopens Table. On a set with variants, verify the Grid result count matches the tiles shown. Verify the toolbar reads Track / Details, on a phone the pinned row holds search, Track / Details and Filter, the Filter sheet changes Show and Group by and its dot plus the count suffix appear when a filter is on, on desktop Group by stays in the sticky bar, Undo on the toast reverses the last tap, and tap adds and long-press removes without adding back, rapid taps persist after reload, and Share opens the share sheet; on desktop verify Share copies the public link.

Existing evidence pointer: apps/api UserChecklistsController.show. This pointer is not a fresh implementation audit.

## UI Page Used
- `/collection/:id`

## Backend API Route Used
- `GET /api/v1/checklists/:id?expand=category,category.parent,subcategory`
- `GET /api/v1/checklists/:id/cards`
- `POST /api/v1/user-checklists/:id/start`
- `GET /api/v1/user-checklists/:id/details` (collection version for quick tracking)
- `PATCH /api/v1/user-checklists/:id/entries`
- `GET /api/v1/checklists/:id/download` (before tracking)
- `GET /api/v1/user-checklists/:id/export` (while tracking)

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
- apps/web/src/pages/Collection/collection.tracker.tsx
- packages/ui-web/src/lib/card-grouping.ts
- packages/ui-web/src/components/patterns/tracker-tile/index.tsx
- packages/api-contracts/src/types.ts
- apps/api/database/seeders/collection_seeder.ts (local-only demo checklists, cards and tracked collections)
- packages/locale/src/locales/en/collection.json
- packages/locale/src/locales/ar/collection.json
- packages/react-query/src/hooks.ts
- apps/api/app/services/checklist_service.ts
- apps/api/app/services/card_service.ts
- apps/api/app/services/filtering_service.ts
- apps/api/app/controllers/cards_controller.ts
- apps/api/tests/functional/card_variants.spec.ts
- apps/api/app/models/checklist.ts
- apps/web/src/components/collections/ShareCollectionMenu.tsx
- packages/ui-web/src/components/radix/dropdown-menu/index.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
