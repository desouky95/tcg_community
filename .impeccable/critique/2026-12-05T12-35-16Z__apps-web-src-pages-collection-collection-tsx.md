---
target: collection detail page
total_score: 17
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 2
target_identity: "file:/Users/ismailmoustafa/Documents/work/next_pull/tcg_community/apps/web/src/pages/Collection/Collection.tsx"
target_fingerprint: "sha256:a169148fab2d5ad9973932c249463ccf631a31b4d5fc255637ffbd58b0fee4db"
target_path: /Users/ismailmoustafa/Documents/work/next_pull/tcg_community/apps/web/src/pages/Collection/Collection.tsx
timestamp: 2026-12-05T12-35-16Z
slug: apps-web-src-pages-collection-collection-tsx
---
# Critique: collection detail page (apps/web /collection/:id)

Score 17/40 (Poor). P0: 2, P1: 2, P2: 1.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | System status | 2 | Owned shown only as a red tint; no completion progress |
| 2 | Real world match | 1 | Three columns all headed "Need"; "Indexed cards/Known holds" jargon |
| 3 | User control | 1 | resetFilters is a no-op (collection.hook.tsx:92) |
| 4 | Consistency | 2 | Off-token bg-red-400; header hardcoded paper in dark; mixed i18n |
| 5 | Error prevention | 2 | Filters selects unwired (Collection.tsx:200) |
| 6 | Recognition | 1 | Must remember what red means and which "Need" is which |
| 7 | Flexibility | 2 | No Missing/Have/Offering quick filters |
| 8 | Minimalist | 3 | Restrained, calm in light mode |
| 9 | Error recovery | 1 | Empty state below fold; reset no-op; no error state |
| 10 | Help | 2 | No legend for colors/counts |

Priority issues:
- [P0] Dark mode header invisible: bg-wax-paper (Collection.tsx:116) doesn't flip; h1 + 4 stats 1.0:1. Fix: bg-background.
- [P0] Broken controls/labels: Need/Need/Need headers (collection.table.tsx:62,71,80); resetFilters no-op; Filters selects dead. Fix: Need/Have/Offer via t(); real reset; wire or remove filters.
- [P1] Ownership unreadable: color-only red bg-red-400 card number, 2.8:1, 48 detector hits. Fix: explicit owned state + owned/total progress + Missing/Have/Offering quick filters.
- [P1] Mobile hides the task: 980px table in 375px, stats hidden md:grid. Fix: stacked rows below sm, compact stats line.
- [P2] Empty state outside table, no error state, no live region. Fix: DataTable.StateRow + error branch.

Minor: "- 2026" orphan separator; 10px stat labels and Filters summary; 32px sort buttons; unlabeled Radix comboboxes; physical border-left in RTL; dead code in hook; z-50 search wrapper.
