# 014 — Compose page sections, phase 1 (library on the homepage)

| Field | Value |
|---|---|
| Status | in review |
| Owner | Claude (fallback for Forge) |
| Worktree | main checkout (uncommitted) |
| Branch | feat/page-sections-phase-1 |
| Complexity | complex (Strapi schema + storefront, two apps) |
| Workflow | Atlas spec -> Forge -> Atlas review -> Scout visual QA |
| Source | [SHOP-012](../prds/storefront/shop-012-compose-page-sections.md) phase 1; mockups `docs/mockups/homepage-sections.html`, `docs/mockups/cms-sections.html` |

## Objective

Editors can build the homepage in Strapi from the SHOP-012 section library, and the storefront homepage renders every new section type through one section registry. Existing homepage content keeps rendering unchanged.

## Context

- Strapi 5.60 lives in `apps/cms`. Components are JSON files under `apps/cms/src/components/<category>/`. Conditional fields already exist in `apps/cms/src/components/navigation/link.json` (`conditions.visible`). Medusa pickers are custom fields `global::medusa-collection`, `global::medusa-category`, `global::medusa-attribute-filters` (registered in `apps/cms/src/index.ts`, `apps/cms/src/admin/app.tsx`).
- Homepage single type: `apps/cms/src/api/homepage/content-types/homepage/schema.json`. Its `sections` dynamic zone accepts `slider.hero-slider`, `homepage.banner-strip`, `homepage.collection-section`.
- `apps/cms/src/components/homepage/product-section.json` and `latest-products.json` are dead: not in the dynamic zone, not rendered. Only `apps/public-web/src/lib/cms/homepage.server.ts:24-25` populates them.
- Typed Strapi client: `packages/strapi-client` (`pnpm --filter @tcg/strapi-client strapi:generate` against a running Strapi). Storefront types derive from it (see `Sections` in `apps/public-web/app/(shared-layout)/page.tsx`).
- Storefront homepage: `apps/public-web/app/(shared-layout)/page.tsx`, `renderSection` switch. Loader: `apps/public-web/src/lib/cms/homepage.server.ts` (`"use cache"`, tag `strapi:storefront-content`). It also has stray `console.log({ homepage })` / `console.log({ error })`; remove them.
- Reuse, don't rewrite:
  - product rows: `src/components/homepage-product-section.tsx` (`ProductSection`, `ProductRow`, `ShopProductCard`, `ProductCarousel` from `@tcg/ui-web`), data in `src/lib/catalog/homepage-product-data.ts` / `homepage-product-queries.ts`, related logic in `related-products.server.ts`
  - missing-list board: `src/components/missing-list-card-selector.tsx` (variants carry `variantId` and `number`)
  - FAQ rendering: `src/components/editorial/blog-sections.tsx` (`editorial.faq` case)
  - links: `resolve()` in `src/lib/catalog/storefront-navigation.server.ts` (`storefrontPath` at line 72)
  - blog list data: `src/lib/cms/editorial.server.ts`
- UI rules: `apps/public-web/AGENTS.md` and `.agents/skills/ui-web-design/SKILL.md`. Tailwind only, no new CSS files; shared components go in `packages/ui-web`. Visual reference is the mockup.
- Repo rules: `AGENTS.md` (no tests unless asked; update SHOP-012 in the same change; fallow check before commit).

## Requirements

### A. Strapi schema (`apps/cms`)

Field lists are in SHOP-012 ("Shared building blocks", "Section library"). Use them as written; field names below are the contract.

1. Shared components in `apps/cms/src/components/shared/`: `section-header`, `item-source`, `media-item`, `text-item`.
   - `item-source`: use `conditions.visible` so product fields show only for `kind = products`, `parentCategoryId`/`fromPage` only for collections/categories, `blogs` only for blogs.
   - `budgetPresets` (on product-showcase) is a `json` field; validate on save (array of positive integers) with a lifecycle or a custom validation that matches how this repo validates elsewhere.
2. Section components in `apps/cms/src/components/section/`: `product-showcase`, `card-grid`, `spotlight`, `feature-strip`, `link-index`, `band`, `variant-board`, `form`. Hide layout-specific fields with `conditions.visible` (`featureImage` only for `feature_list`, `chips` only for `controls = chips`, `budgetPresets` only for `controls = budget`). card-grid `items` can't depend on the nested source's `kind` (conditions can't read into another component), so leave it visible and ignore it unless the source kind is `manual`.
3. New collection type `faq-entry` (`questionEn/Ar` string required, `answerEn/Ar` richtext required). Add `entries` (manyToMany relation to `api::faq-entry.faq-entry`) to `editorial.faq`, and make `items` no longer required (`min` removed), so a FAQ can use entries, items or both. Existing blog FAQ content must stay valid.
4. `navigation.link`: add enum value `contact` and a `contact` string field visible only for that kind.
5. Homepage `sections` dynamic zone: add the 8 `section.*` components and `editorial.faq`. Keep `slider.hero-slider`, `homepage.banner-strip`, `homepage.collection-section` (existing entries must keep working; editors migrate them by hand later).
6. Delete `homepage/product-section.json` and `homepage/latest-products.json`.
7. Public read permission for `faq-entry` the same way other public content types are granted in this repo (check bootstrap/seed code before choosing).
8. Regenerate `packages/strapi-client`.

### B. Storefront (`apps/public-web`)

1. **Loader:** populate every new component in `fetchHomepage` (nested media, relations, `navigation.link` targets the same way storefront-navigation does). Remove the two dead populate entries and the `console.log` lines.
2. **Section registry:** replace `renderSection` with a registry module (for example `src/components/sections/registry.tsx`) mapping `__component` to a renderer. Homepage uses it now; it must not depend on homepage-only types so ScopedListing and the product page can use it in phase 2. Keep current hero snow behaviour and current `collection-section` / `banner-strip` output identical.
3. **Item source resolver** (server, cached with existing Medusa revalidate + `strapi:storefront-content` tag): one function taking a `shared.item-source` value and a page context, returning products (Medusa, live prices via the existing region lookup), collections, categories (top level, or children of `parentCategoryId`), blogs (picked or latest), or manual items. Phase 1 product modes: `manual`, `collection`, `category`, `related` is phase 2, `context` resolves to hidden on the homepage, `recently_viewed` renders an empty client shell filled from `localStorage` (store the last 10 viewed product IDs on the product page; read them in a small client component; hide when empty). Filters: `productKind`, `stock`, `productType` (Medusa product types `Pre-order`, `Coming Soon`), `maxPrice`, `sort` (`best_selling`/`most_wanted` = hide the section for now), `limit`.
4. **Renderers**, one per type, matching the mockup sections:
   - product-showcase: layouts `rail` / `grid` / `feature_list` / `ranked`; `cardStyle`; `controls` `budget` (client slider filtering already-fetched products by price, presets from `budgetPresets`) and `chips`; `action` only `default` in phase 1.
   - card-grid: layouts `rail` / `grid` / `shelf` / `columns` / `full`; `aspect`; `textOverlay`; a card with `product` shows its live price; a card with `videoUrl` shows the poster and opens the video only on tap (no third-party script before the tap).
   - spotlight: media layouts `single` / `tilted` / `fan` / `shelf`; `mediaSide`; optional `source` replaces media with live products; quote; up to 2 CTAs.
   - feature-strip: `inline` / `tiles`; `iconImage` wins over `icon` (fixed icon set in code).
   - link-index: `navigation = true` mirrors the main menu (reuse storefront-navigation data); categories source; manual `groups`.
   - band: hidden outside `startsAt`–`endsAt`; copy-code button when `code` is set; `tone`.
   - variant-board: reuse `MissingListCardSelector` logic for the chosen product(s); steps; CTA.
   - form: render nothing in phase 1 (backend is phase 3). Do not render a form that cannot submit.
   - faq: reuse the blog FAQ renderer; merge `entries` then `items`; emit FAQPage JSON-LD.
5. **Links:** `contact` kind resolves only `tel:` and `mailto:` values; anything else is dropped. `path` stays internal-only.
6. **Locale:** EN/AR fields, Arabic RTL, fallback to English when Arabic is empty, the same way editorial components do. New UI strings go in `packages/locale`.
7. **Empty/failure:** a section whose source resolves to nothing, or whose fetch throws, renders nothing. Product sections sit in `<Suspense>` with the existing fallback pattern so they never block the page.
8. Update SHOP-012 (Related Files, phase status) to match what was built.

## Out of scope

- Page Sections collection type and rendering on category, collection and product pages (phase 2), `context` and `related` modes there.
- Form submission backend, `notify_restock`, `most_wanted`, `best_selling` (phase 3).
- Migrating existing homepage `collection-section` / `banner-strip` entries or removing them from the dynamic zone. Do not touch production content.
- Changing the hero slider or the Banner content type.

## Acceptance criteria

- [ ] Each of the 8 `section.*` components and `editorial.faq` can be added, saved and published on the Homepage in the Strapi admin; conditional fields show and hide as specified.
- [ ] `budgetPresets` rejects a value that is not an array of positive integers on save.
- [ ] Existing homepage content (hero, collection sections, banner strips) renders the same as before.
- [ ] product-showcase renders live Medusa prices with a manual source and with a collection source; `stock`/`productType` filters work; `ranked` layout numbers rows.
- [ ] card-grid renders albums from a collections source, competitions from a categories source (children of a parent), and posts from a blogs source with no code changes between them.
- [ ] Recently viewed is empty on a first visit and shows viewed products after visiting product pages.
- [ ] An empty or failing source hides its section; the rest of the page still renders.
- [ ] FAQ with shared entries renders and outputs valid FAQPage JSON-LD.
- [ ] `contact` links render `tel:`/`mailto:` hrefs; other values are dropped.
- [ ] Arabic pages render RTL with Arabic text, falling back to English.
- [ ] `pnpm --filter public-web typecheck`, the public-web build, the CMS build, and `fallow audit` pass.

## Edge cases and risks

- Deleting the two dead component files: Strapi does not drop their tables automatically; confirm nothing in the DB references them before deleting (they were never in a dynamic zone).
- Making `editorial.faq.items` optional changes an existing component used by blogs; confirm existing blogs still save.
- Video embeds: no Instagram/TikTok/YouTube script before a tap.
- `budget` controls filter client-side over at most `limit` products (max 48); fine at that size.
- Type generation needs a running Strapi with the new schema; if unavailable, report it rather than hand-editing generated files.

## Testing

No new automated tests unless the user asks (repo rule). Run: public-web typecheck and build, CMS build, `fallow audit --format json --quiet --explain --gate-marker agent`. Scout: compare the homepage with `docs/mockups/homepage-sections.html` on desktop and 375px, EN and AR.

## Progress

- Done: Strapi schema (A1–A8), storefront registry, item-source resolver, all renderers, recently viewed, contact links, SHOP-012 and SHOP-003 updates.
- In flight: none.
- Next: Atlas review; Scout visual QA against the mockup with real content; decide on the fallow complexity gate (see checks).
- Checks run (command -> result):
  - Throwaway Strapi (local Postgres on 5544, port 1447) boots with the new schema -> OK; production DB never touched.
  - `strapi-types generate` against it -> client regenerated, `tsc` on the package OK.
  - Admin/REST: homepage with one of each section saves and publishes -> 200; `budgetPresets: ["1,000", 2]` -> 400 with the custom message.
  - `pnpm --filter @tcg/public-web typecheck` (tsc --noEmit) -> pass.
  - `pnpm build` (apps/public-web) -> pass (Next printed a security-upgrade notice on the first run; not acted on).
  - `pnpm build` (apps/cms) -> pass.
  - Browser, before the complexity refactor, against local Medusa: every section rendered; FAQPage JSON-LD present; `tel:` link resolved; budget slider + presets; ranked list; Arabic RTL with English fallback; no horizontal overflow at 375px; recently viewed hidden first, then shows the viewed product. Fixed: spotlight fan with one image overlapping, lime-on-lime accent button, cramped variant board.
  - After the refactor: typecheck + build pass; rendered check not repeated because local Medusa stopped (the shared layout errors when Medusa is down, on every page, pre-existing).
  - `fallow audit` -> fail: no dead code introduced; complexity findings on new untested functions (CRAP with no coverage; repo policy is no tests unless asked) plus findings and one duplication group from unrelated uncommitted changes in apps/api, apps/backend and account/track pages.

## Review findings

## QA findings

## Log

- 2026-12-24 — Atlas — spec written from SHOP-012 phase 1; user asked to start implementing.
- 2026-12-24 — Claude — Orca not running; user chose "build it here". Phase 1 implemented, uncommitted.
- 2026-12-24 — Claude — added `apps/cms/scripts/seed-page-sections-demo.mjs` (demo content for every section; `--draft` tested on a throwaway DB: 20 sections in the draft, published homepage unchanged, rerun refused).
- 2026-12-24 — Claude — renderers rebuilt to the mockup compositions with a shared Embla `Rail`; design gaps fixed (trust-strip grid, compact finder board, Collector Disk button, FAQ intro, chase trait, album tag, seeder picks Strapi-synced products). Local draft re-seeded.
- 2026-12-24 — Claude — missing sections fixed: category sources include sub-categories; `upcoming` product type; data-driven seeder; drop-alert signups (Strapi type + server action, token-gated) placed in the FAQ. Local draft re-seeded.
