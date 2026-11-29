---
target: shop page
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/Users/ismailmoustafa/Documents/work/next_pull/tcg_community/apps/public-web/app/(shared-layout)/(store)/shop/page.tsx"
target_fingerprint: "sha256:ddee29cb286b2d67b703f0103eeffb1cd3381f261945651a390747259db4a4cd"
target_path: /Users/ismailmoustafa/Documents/work/next_pull/tcg_community/apps/public-web/app/(shared-layout)/(store)/shop/page.tsx
timestamp: 2026-11-29T18-05-44Z
slug: web-app-shared-layout-store-shop-page-tsx-31a11254
---
# Critique: /shop (apps/public-web/app/(shared-layout)/(store)/shop/page.tsx)

Method: dual-agent (A: design review · B: detector/browser)

## Design Health Score: 23/40 (Acceptable)

| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 2 | Text-only loading fallbacks; compact toggle double-signals (label swap + aria-pressed) |
| 2 | Match System / Real World | 2 | "Missing Lists" collection vs "Missing List" category; "Pre orders" in 3 places; Medusa taxonomy leaks |
| 3 | User Control and Freedom | 2 | Clear filters `href="?"` drops `browse` context |
| 4 | Consistency and Standards | 2 | "All products" under browse H1; "Newest" vs "Date, new to old"; card title heading levels differ |
| 5 | Error Prevention | 3 | Invalid price range blocked; price sort hidden when pricing fails |
| 6 | Recognition Rather Than Recall | 2 | "Sort: Newest" looks like a control but is static; tiles carry no imagery/metadata |
| 7 | Flexibility and Efficiency | 3 | Compact mode persists, URL state shareable; no search / set / year filter |
| 8 | Aesthetic and Minimalist Design | 2 | 11 identical discovery slabs outweigh 3 products; filler "Scroll sideways" copy |
| 9 | Error Recovery | 3 | Retry exists but `/shop` retry drops filters |
| 10 | Help and Documentation | 2 | Nothing explains "Missing list" / "Open pack" |

## Design Specificity Verdict
Split. Missing-list pack card + Open-pack reveal = authored, TCG-specific, the page's peak. Everything around it (H1 → Browse collections → Shop by category → All products) is a category-interchangeable store skeleton. Discovery tiles: 11 near-identical navy/blue slabs with lime spark, name-only (discovery-section.tsx:83-90).

Detector: CLI clean (0) across shop/ and _components/. Browser overlay: 6 anti-patterns. Real: Open-pack button white on #2979FF = 4.0:1 (fails AA 4.5:1, 16px/800 not large text); nav mega-menu `transition-[height]` (motion-safe, low severity). Likely false positives: 3x clipped-overflow (brand-logo wrapper, card art tiles — decorative clip layers).

## Priority Issues
1. [P1] Inventory buried under undifferentiated discovery. Mobile products start below viewport 2. Fix: lead with grid or collapse discovery to compact chips (compact mode already does it — make it mobile default); give tiles real cover art/metadata; merge duplicate Missing Lists entry points. → layout, distill
2. [P1] Arabic/RTL half-done. Only browseTitle localized; body LTR, copy English, prices `Intl.NumberFormat("en")` (product-listing.tsx:170). Fix: dir=rtl, route strings via i18n, locale-format prices. → harden, adapt
3. [P1] Primary blue button contrast fails AA (4.0:1). Open pack button; tiles' white on blue ~3.6:1. Fix: darken blue fill for text-bearing buttons (or navy text / lime) to ≥4.5:1. → audit, colorize
4. [P2] Clearing filters drops browse context (`href="?"` product-listing.tsx:145,194; filter-drawer.tsx:25). Fix: build href preserving browse. → harden
5. [P2] Browse-view copy mismatch + inert missing-list cards. "All products" hard-coded (shop-product-heading.tsx:7); no destination description; cards without stickers look identical but don't open (missing-list-product-card.tsx:24); Open pack covers ~40% art on mobile; stray console.log (:23). → clarify, polish

## Persona Red Flags
- Alex: no search/set/year filter; sort hidden in drawer; compact doesn't change grid density; Prev/Next only.
- Jordan: no explanation of Missing list / Open pack; collections/categories/nav overlap; instruction copy replaces affordance.
- Set-completing collector: can't filter by set/number/needed stickers; Missing Stickers page has no description; pack preview missing on some cards.

## Minor Observations
- discovery-section.tsx:22-23 early return before hook (rules of hooks).
- discovery-section.tsx:29 chevron `open:rotate-180` never rotates — use group/group-open.
- Compact summaries lose H2 semantics.
- rounded-xl (16px) tiles/skeletons vs 8–12px spec.
- 4-col grid with ≤3 products leaves dead space.
- Lime on every tile/card breaks "lime sparingly".
- page.tsx:27 protocol guard commented out — any URL scheme accepted.
- CommerceCustomerLink GET+POST every visit.

## Questions to Consider
- If the pack reveal is the one thing no other store has, why is it 4th on the page?
- Should sticker hunters start from "what I need" (set + number) instead of "what you stock"?
- Would 3 real set covers with "N lists live" sell more than 11 identical slabs?
