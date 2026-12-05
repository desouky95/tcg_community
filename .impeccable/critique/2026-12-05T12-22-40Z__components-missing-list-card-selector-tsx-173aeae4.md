---
target: missing-list product display
total_score: 22
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:/Users/ismailmoustafa/Documents/work/next_pull/tcg_community/apps/public-web/src/components/missing-list-card-selector.tsx"
target_fingerprint: "sha256:05a589d0826d119baf79524261943638d91dd2c1dbe3e0a26a725d9a2930353a"
target_path: /Users/ismailmoustafa/Documents/work/next_pull/tcg_community/apps/public-web/src/components/missing-list-card-selector.tsx
timestamp: 2026-12-05T12-22-40Z
slug: components-missing-list-card-selector-tsx-173aeae4
---
# Critique: missing-list-card-selector (missing-list product display)

Score 22/40 (Acceptable). P0: 1, P1: 3, P2: 1.

## Heuristics
1 Status 2 · 2 Real world 1 · 3 Control 3 · 4 Consistency 2 · 5 Error prevention 2 · 6 Recognition 2 · 7 Efficiency 1 · 8 Minimalist 3 · 9 Error recovery 2 · 10 Help 2

## Specificity
Generic browse-and-checkbox grid in brand colours. Collectors arrive with a list of numbers; UI only supports one-card-at-a-time browsing across 50 pages (1184-card set).

## Priority issues
- [P0] Add-to-cart CTA navy on navy panel (both #101B2D): reads as text. Fix: blue or inverted paper button. (polish/colorize)
- [P1] No bulk number entry: paste "12, 47, 103-110" -> resolve, show found/sold out/not in set, add all. Backend exact numbers= lookup. (shape)
- [P1] Mobile: summary+CTA at y=5704 of 6695px; cards start at y=949. Fix: sticky bottom bar under lg, compact cover header. (adapt/layout)
- [P1] Search substring + submit-only: "12" matches 112, 120-129. Fix: exact-number-first, ranges, debounced. (harden)
- [P2] Single shared error state: add failure hides grid on refetch path; run-on failure sentence. Fix: split loadError/addError, per-row failures in tray. (harden/clarify)

## Detector
CLI: 0 findings. Browser: first-viewport-column-overflow (line 146, real), cramped-padding on CTA (false positive, fixed 50px height), flat type hierarchy (page-level), 2 header findings outside target.

## Minor
"1 cards" plural; "card types" jargon; stepper buttons 40x40 (<44); no clear-search in empty state; no hide-sold-out; no per-row remove in summary; en-EG vs en money format; description pushes cards down.
