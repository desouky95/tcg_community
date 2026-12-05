---
target: collection page table
total_score: 22
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 3
target_identity: "file:/Users/ismailmoustafa/Documents/work/next_pull/tcg_community/apps/web/src/pages/Collection/Collection.tsx"
target_fingerprint: "sha256:221237b89e94a799b2fad715d4bcc0b22d9ef0a8a9a8017ff062ecf3115f8555"
target_path: /Users/ismailmoustafa/Documents/work/next_pull/tcg_community/apps/web/src/pages/Collection/Collection.tsx
timestamp: 2026-12-05T13-25-44Z
slug: apps-web-src-pages-collection-collection-tsx
---
# Critique: collection card table (apps/web/src/pages/Collection)

Score 22/40 (Acceptable). Scores: 1:2, 2:3, 3:2, 4:2, 5:3, 6:2, 7:1, 8:3, 9:2, 10:2.

## Priority issues
- [P0] Summary strip totals are always 0: Checklist.needs/holds/offers sum `cards`, but the page requests expand=category only (collection.api.ts, checklist_service.ts:31-47). Fix: SUM(need_count/hold_count/offer_count) in the API instead of preloading 1118 cards.
- [P0] Sort/search unmounts the table to a skeleton (Collection.tsx:202-221) -> focus to BODY, scroll lost, flash. Fix: placeholderData keepPreviousData; skeleton only when no data; aria-busy.
- [P1] Mobile: min-w-176 inside 342px pushes Wanted/Held/Offered off-screen; horizontal scrollbar 76k px down; sticky header inert; summary hidden below md. Fix: stacked mobile row with compact W/H/O line, sticky toolbar, virtualize rows.
- [P1] Sort state invisible (static ArrowUpDown, Collection.tsx:256); header casing/font inconsistent; sort buttons 32px. Fix: ArrowUp/Down for active column, uppercase font-display labels, min-h-11.
- [P1] Copy promises filters that do not exist; dead filters/uniqueValues in collection.hook.tsx:63-82. Fix: All/Missing/Owned/Has offers segmented control + section select, or reword empty state to echo the query.
- [P2] Count chips: zeros chipped like signal; Held chip invisible in dark mode; lime overused on Owned pill. Fix: muted dash for zero, one neutral chip, lime reserved for trade matches.

## Detector
CLI: 0 findings in Collection dir and ui-web data-table. Overlay: 8 findings, none inside the table (header side-tab and logo clip are likely false positives; 4x undersized-ui-text 10.24px on stat labels is real; all-caps title borderline).
