# SHOP-012: Compose page sections

> Status: **Proposed, not implemented.** This PRD records the plan agreed from the homepage section mockup (`docs/mockups/homepage-sections.html`). No schema or storefront code exists yet.

## Outcome and scope

Editors build the homepage, category pages, collection pages and product pages from one shared library of generic Strapi sections. Each section type stores layout and copy only. Product data comes from a configurable product source that reads Medusa at render time, so the same section type works with different data on any page.

In scope: the generic section library, where each section may appear, and how editors attach sections to category, collection and product pages.

Out of scope for the first release: the restock-alert and signup backends, missing-list demand reporting, and Collector Disk features (still coming soon with no launch date, see SHOP-001).

## Requirements

### Section-to-page map

Mockup numbers refer to `docs/mockups/homepage-sections.html`. ✓ = good fit, – = not recommended.

| # | Mockup section | Home | Category | Collection | Product | Notes |
|---|---|---|---|---|---|---|
| 1 | Pick your album | ✓ | ✓ | ✓ sibling albums | – | Same tile grid on all pages |
| 2 | Missing-list finder | ✓ | ✓ missing-list categories | ✓ the collection's missing list | – | The product page already has `MissingListCardSelector` |
| 3 | Next drops | ✓ | ✓ scoped | ✓ scoped | – | Pre-order / Coming Soon product types |
| 4 | Why Next Pull strip | ✓ | ✓ | – | ✓ compact, under the purchase panel | Claims need business confirmation |
| 5 | Collector Disk teaser | ✓ | – | – | – | Homepage only |
| 6 | From the blog | ✓ | ✓ related posts | ✓ related posts | ✓ related posts | Manual picks per page |
| 7 | FAQ | ✓ | ✓ | ✓ e.g. "what's in a box" | ✓ shipping / pre-order | Emits FAQPage JSON-LD |
| 7b | Drop alerts signup | ✓ | – | ✓ "tell me when this set drops" | – | Needs a backend (phase 3) |
| 8 | Shop by category index | ✓ | ✓ subcategories | – | – | On category pages, uses the category's children |
| 9 | Gifts by budget | ✓ | ✓ gift / entertainment | – | – | Seasonal |
| 10 | Chase cards | ✓ | ✓ singles | ✓ the set's singles | – | |
| 11 | Promo code band | ✓ | ✓ | ✓ | ✓ when the product is eligible | |
| 12 | Pull of the week | ✓ | – | ✓ a pull from this set | ✓ a pull from this product | |
| 13 | Recently viewed | ✓ | ✓ | ✓ | ✓ bottom of page | Stored in the browser only |
| 14 | Help strip | – | – | – | – | Already covered by the SHOP-008 footer order-help strip and Support column. Do not add. |
| 15 | Shop by competition | ✓ | ✓ football parent categories | – | – | |
| 16 | Start here | ✓ | ✓ parent categories | – | – | |
| 17 | Just sold out | ✓ | ✓ singles | ✓ | – | Notify needs a backend (phase 3); per-product notify belongs in the purchase panel |
| 18 | Not just football | ✓ | – | – | – | |
| 19 | Watch the openings | ✓ | ✓ | ✓ box breaks of this set | ✓ this product opened | |
| 20 | Most wanted stickers | ✓ | ✓ missing-list categories | ✓ the album's missing list | – | Needs demand data (phase 3) |

### Conventions

- New components carry English and Arabic text as `…En` / `…Ar` field pairs, like the existing `editorial.*` and `navigation.*` components. The existing `homepage.*` components stay English-only until migrated.
- Every link reuses `navigation.link`: kind `path`, `category`, `collection`, `page` or `blog`, plus optional attribute filters.
- Product choices reuse the existing `global::medusa-collection`, `global::medusa-category` and `global::medusa-attribute-filters` custom fields. Prices, stock and availability always come from Medusa at render time, never from Strapi.
- A section with no resolvable content (an empty product source or missing media) is hidden, not shown empty.

### Shared building blocks (`shared.*`)

| Component | Fields | Used by |
|---|---|---|
| `shared.section-header` | `headingEn/Ar` (required), `introEn/Ar`, `link` (navigation.link), `theme` enum `light \| dark \| accent` | every section |
| `shared.product-source` | `mode` enum `manual \| collection \| category \| context \| recently_viewed \| related`; `products` (relation, manual mode); `collection`; `categoryId`; `filters`; `productKind` enum `any \| normal \| missing_list`; `availability` enum `any \| in_stock \| sold_out \| pre_order \| coming_soon`; `sort` enum `manual \| newest \| price_asc \| price_desc`; `limit` (1–48, default 8); `maxPrice` (EGP, optional) | product-showcase, missing-list-finder, ranked-list |
| `shared.media-item` | `image` (required), `altEn/Ar`, `titleEn/Ar`, `subtitleEn/Ar`, `badgeEn/Ar`, `link` | tile-grid, spotlight |
| `shared.text-item` | `icon` enum (a fixed icon set), `titleEn/Ar`, `bodyEn/Ar`, `link` | feature-strip, spotlight, missing-list-finder steps |
| `shared.choice` | `image`, `product` (relation; its live price is shown), `titleEn/Ar`, `bodyEn/Ar`, `link` | choice-columns |
| `shared.video` | `url` (Instagram, TikTok or YouTube), `poster`, `titleEn/Ar` | video-rail |
| `shared.ranked-item` | `label` (e.g. a sticker number), `titleEn/Ar`, `subtitleEn/Ar`, `value` (0–100) | ranked-list |

How the `context` source mode resolves:
- category page: the current category
- collection page: the current collection
- product page: the product's collection
- homepage: hidden

`related` reuses the existing related-products logic. `recently_viewed` is read in the browser and is hidden on the first visit.

### Section library (`section.*`)

| Component | Fields beyond `header` | Covers mockup # |
|---|---|---|
| `section.tile-grid` | `layout` `rail \| grid \| shelf`, `aspect` `portrait \| square \| landscape`, `textOverlay` bool, `items` shared.media-item (1–24) | 1, 15 |
| `section.product-showcase` | `source`, `layout` `rail \| grid \| feature_list`, `cardStyle` `standard \| collectible \| muted`, `featureImage` (feature_list layout), `controls` `none \| budget \| chips`, `chips` navigation.link (max 8), `budgetPresets` (comma-separated EGP values), `action` `default \| notify_restock` | 3, 9, 10, 13, 17; can later replace `homepage.collection-section`, `homepage.product-section`, `homepage.latest-products` and `editorial.products` |
| `section.missing-list-finder` | `source` (forced to `productKind = missing_list`), `steps` shared.text-item (max 4), `cta` navigation.link | 2 |
| `section.feature-strip` | `layout` `inline \| tiles`, `items` shared.text-item (2–6) | 4 |
| `section.spotlight` | `badgeEn/Ar`, `bodyEn/Ar`, `points` shared.text-item (max 4), `media` (images, max 4), `mediaLayout` `single \| tilted \| fan \| shelf`, `mediaSide` `start \| end`, `quoteEn/Ar`, `attributionEn/Ar`, `ctas` navigation.link (max 2) | 5, 12, 18 |
| `section.article-list` | `mode` `latest \| manual`, `blogs` (relation), `limit` (1–6), `layout` `feature_list \| grid` | 6 |
| `editorial.faq` (existing) | add it to the new dynamic zones; the storefront adds FAQPage JSON-LD | 7 |
| `section.signup` | `bodyEn/Ar`, `list` `drops \| restocks \| newsletter`, `buttonEn/Ar` | 7b (phase 3) |
| `section.link-index` | `mode` `navigation \| category_children \| manual`, `groups` navigation.group (manual mode) | 8 |
| `section.promo-band` | `titleEn/Ar`, `bodyEn/Ar`, `code`, `startsAt`, `endsAt`, `link`, `tone` `blue \| navy \| lime` | 11 |
| `section.choice-columns` | `items` shared.choice (2–4) | 16 |
| `section.video-rail` | `items` shared.video (1–12) | 19 |
| `section.ranked-list` | `mode` `missing_list_demand \| manual`, `source`, `items` shared.ranked-item (manual mode), `cta` | 20 |

The existing `slider.hero-slider` and `homepage.banner-strip` stay as they are and are allowed in every new dynamic zone.

### Placing sections on pages

- **Homepage:** the `homepage.sections` dynamic zone also accepts every `section.*` component plus `editorial.faq`. Existing entries stay valid.
- **Category, collection and product pages:** a new **Page Sections** collection type (`page-sections`), following the Listing Banner pattern:
  - `target` enum: `category`, `collection`, `product`, `all_categories`, `all_collections` or `all_products`.
  - `categoryId`, `collection` or `product`: the matching field, shown only for its target.
  - `slot` enum: `top` (above the listing grid or product details), `after_main` (below the grid or purchase area) or `bottom`.
  - `includeDefaults` bool, default true. When true, sections from the matching `all_*` entry for the same slot render after the specific entry's sections. When false, the specific entry replaces them.
  - `sections`: a dynamic zone with the same component list as the homepage.
- If several published entries match the same target and slot, the most recently published one wins, as with Listing Banner.

### Storefront rendering

- One section registry maps each `__component` to its renderer. It replaces the `renderSection` switch in `app/(shared-layout)/page.tsx` and is shared by the homepage, `ScopedListing` and the product page.
- Product sources resolve on the server against the Medusa Store API, using the page context. Results are cached and tagged `strapi:storefront-content`, and Medusa data revalidates on the existing two-minute interval.
- Renderers follow `DESIGN.md` and the mockup: navy-led, lime used sparingly, Arabic RTL, 44px targets, reduced-motion support.

### Phases

1. **Library on the homepage (data already exists):** the shared components plus tile-grid, product-showcase, feature-strip, spotlight, article-list, link-index, promo-band, choice-columns, video-rail and FAQ.
2. **Page Sections type:** rendering on category, collection and product pages, including the `context` and `related` source modes.
3. **Backend-dependent sections:**
   - signup and the `notify_restock` action: a subscription store and email sending
   - ranked-list `missing_list_demand`: aggregated missing-list order lines
   - missing-list-finder sticker numbers: per-sticker data on missing-list products

### Open decisions

- Should the promo code come from a new `global::medusa-promotion` picker instead of typed text, so expired codes hide automatically?
- Should `homepage.collection-section` and `editorial.products` be migrated to `section.product-showcase`, and when?
- What is the data source for the sticker numbers in the missing-list finder: variants, product metadata or CMS sticker media order?
- The business must confirm the delivery, payment and authenticity claims used in the feature strip and FAQ.

## Acceptance and verification

- Every `section.*` component can be added, saved and published in the Homepage and Page Sections dynamic zones in the Strapi admin.
- The same component, for example `section.product-showcase`, renders on the homepage with a manual source and on a category page with the `context` source, each showing that page's products and live Medusa prices.
- A Page Sections entry with `target = all_categories` appears on every category page. A specific category entry with `includeDefaults = false` replaces it for that category only.
- An empty product source hides its section. A Medusa outage shows the existing localized unavailable state, not a broken layout.
- English and Arabic text render with the correct direction. Missing Arabic text falls back to English.
- FAQ sections produce valid FAQPage structured data.
- Publish, unpublish and delete webhooks expire the cached sections.

## UI Page Used

- `/` (homepage)
- `/categories/{handle}`
- `/collections/{handle}`
- `/shop/{handle}`
- Strapi admin: Content Manager → Homepage, Page Sections

## Backend API Route Used

- Strapi REST: `GET /api/homepage`, `GET /api/page-sections` (proposed)
- Medusa Store API: `GET /store/products` (product sources), existing related-products lookup
- CMS admin pickers: `GET /medusa-collections/collections`, `/categories`, `/attributes`
- Phase 3, not yet designed: restock and drop-alert subscriptions, missing-list demand

## Related Files

- docs/mockups/homepage-sections.html
- apps/cms/src/api/homepage/content-types/homepage/schema.json
- apps/cms/src/api/listing-banner/content-types/listing-banner/schema.json
- apps/cms/src/components/homepage/collection-section.json
- apps/cms/src/components/editorial/faq.json
- apps/cms/src/components/editorial/products.json
- apps/cms/src/components/navigation/link.json
- apps/cms/src/components/navigation/group.json
- apps/cms/src/index.ts
- apps/cms/src/admin/app.tsx
- apps/public-web/app/(shared-layout)/page.tsx
- apps/public-web/src/lib/cms/homepage.server.ts
- apps/public-web/src/components/homepage-product-section.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/scoped-listing.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/page.tsx
- docs/prds/storefront/shop-008-manage-storefront-content.md

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
