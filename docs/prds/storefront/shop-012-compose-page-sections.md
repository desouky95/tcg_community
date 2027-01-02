# SHOP-012: Compose page sections

> Status: **Phase 1 implemented (homepage), not yet deployed.** Phases 2 and 3 are proposed. Plan from the homepage section mockup (`docs/mockups/homepage-sections.html`) and the Strapi concept (`docs/mockups/cms-sections.html`); build record in `docs/tasks/014-compose-page-sections-phase-1.md`.
>
> **Deploy order:** deploy the CMS before the storefront. The storefront asks Strapi to populate the new components; an older CMS rejects that request and the homepage shows its "temporarily unavailable" state.

## Outcome and scope

Editors build the homepage, category pages, collection pages and product pages from one shared library of 10 generic Strapi section types. Each section type stores layout and copy only. Its content comes from a shared **item source** that can read products, collections, categories or blog posts at render time, or take items picked by hand. The same section type therefore works with different data on any page.

In scope: the generic section library, where each section may appear, and how editors attach sections to category, collection and product pages. All 20 mockup sections are kept.

Out of scope for the first release: the form (subscription) backend, missing-list demand ranking, and Collector Disk features (still coming soon with no launch date, see SHOP-001).

## Requirements

### Section-to-page map

Mockup numbers refer to `docs/mockups/homepage-sections.html`. ✓ = good fit, – = not recommended.

| # | Mockup section | Section type | Home | Category | Collection | Product | Notes |
|---|---|---|---|---|---|---|---|
| 1 | Pick your album | card-grid | ✓ | ✓ | ✓ sibling albums | – | Source: collections |
| 2 | Missing-list finder | variant-board | ✓ | ✓ missing-list categories | ✓ the collection's missing list | – | The product page already has `MissingListCardSelector` |
| 3 | Next drops | product-showcase | ✓ | ✓ scoped | ✓ scoped | – | `productType = pre_order \| coming_soon`, `stock = in_stock` |
| 4 | Why Next Pull strip | feature-strip | ✓ | ✓ | – | ✓ compact, under the purchase panel | Claims need business confirmation |
| 5 | Collector Disk teaser | spotlight | ✓ | – | – | – | Homepage only |
| 6 | From the blog | card-grid | ✓ | ✓ related posts | ✓ related posts | ✓ related posts | Source: blogs |
| 7 | FAQ | faq | ✓ | ✓ | ✓ e.g. "what's in a box" | ✓ shipping / pre-order | Emits FAQPage JSON-LD |
| 7b | Drop alerts signup | form | ✓ | – | ✓ "tell me when this set drops" | – | Needs a backend (phase 3) |
| 8 | Shop by category index | link-index | ✓ | ✓ subcategories | – | – | Source: categories |
| 9 | Gifts by budget | product-showcase | ✓ | ✓ gift / entertainment | – | – | Seasonal |
| 10 | Chase cards | product-showcase | ✓ | ✓ singles | ✓ the set's singles | – | |
| 11 | Promo code band | band | ✓ | ✓ | ✓ | ✓ when the product is eligible | |
| 12 | Pull of the week | spotlight | ✓ | – | ✓ a pull from this set | ✓ a pull from this product | |
| 13 | Recently viewed | product-showcase | ✓ | ✓ | ✓ | ✓ bottom of page | Filled in the browser |
| 14 | Help strip | feature-strip | ✓ | ✓ | ✓ | ✓ | Overlaps the SHOP-008 footer order-help strip, so place it where it adds something (for example phone and email above a long product page) |
| 15 | Shop by competition | card-grid | ✓ | ✓ football parent categories | – | – | Source: categories, children of Football |
| 16 | Start here | card-grid | ✓ | ✓ parent categories | – | – | `layout = columns`, each card has a product |
| 17 | Just sold out | product-showcase | ✓ | ✓ singles | ✓ | – | Notify uses the phase 3 form backend; per-product notify belongs in the purchase panel |
| 18 | Not just football | spotlight | ✓ | – | – | – | Optional source shows live Entertainment products |
| 19 | Watch the openings | card-grid | ✓ | ✓ | ✓ box breaks of this set | ✓ this product opened | Cards with `videoUrl` |
| 20 | Most wanted stickers | product-showcase | ✓ | ✓ missing-list categories | ✓ the album's missing list | – | `layout = ranked`; the `most_wanted` sort needs phase 3 |

### Conventions

- New components carry English and Arabic text as `…En` / `…Ar` field pairs, like the existing `editorial.*` and `navigation.*` components. The existing `homepage.*` components stay English-only until migrated.
- Every link reuses `navigation.link`: kind `path`, `category`, `collection`, `page` or `blog`, plus optional attribute filters. A new kind `contact` holds a `tel:` or `mailto:` value; `path` keeps accepting internal paths only.
- Medusa choices reuse the existing `global::medusa-collection`, `global::medusa-category` and `global::medusa-attribute-filters` custom fields. Prices, stock and availability always come from Medusa at render time, never from Strapi.
- Fields that only apply to some layouts or source kinds use Strapi `conditions` (as `navigation/link.json` does), so editors only see fields that do something.
- A section with no resolvable content (an empty source or missing media) is hidden, not shown empty.

### Shared building blocks (`shared.*`)

| Component | Fields | Used by |
|---|---|---|
| `shared.section-header` | `headingEn/Ar` (required), `introEn/Ar`, `link` (navigation.link), `theme` enum `light \| dark \| accent` | every section |
| `shared.item-source` | `kind` enum `products \| collections \| categories \| blogs \| manual`; for products: `mode` enum `manual \| all \| collection \| category \| context \| recently_viewed \| related`, `products` (relation), `collection`, `categoryId`, `filters`, `productKind` enum `any \| normal \| missing_list`, `stock` enum `any \| in_stock \| sold_out`, `productType` enum `any \| pre_order \| coming_soon \| upcoming` (upcoming = both), `offer` enum `any \| offers \| promotion \| promo_code`, `maxPrice` (EGP); for collections and categories: `parentCategoryId` (empty = top level; `fromPage` bool = the current page's children); for blogs: `blogs` (relation; empty = latest); for all kinds: `sort` enum `manual \| newest \| price_asc \| price_desc \| best_selling \| most_wanted`, `limit` (1–48, default 8) | product-showcase, card-grid, link-index, spotlight, variant-board |
| `shared.media-item` | `image`, `altEn/Ar`, `titleEn/Ar`, `subtitleEn/Ar`, `badgeEn/Ar`, `link`, `product` (relation, optional; shows its live price), `videoUrl` (Instagram, TikTok or YouTube, optional) | card-grid (manual kind), spotlight |
| `shared.text-item` | `icon` enum (a fixed icon set), `iconImage` (media, optional; wins over `icon`), `titleEn/Ar`, `bodyEn/Ar`, `link` | feature-strip, spotlight points, variant-board steps |

The product `all` mode reads the newest products across the whole store; it needs no collection or category. As in the collection and category modes, filters and price sorting apply only to the newest `limit × 3` products (at most 48), so a narrow filter can show fewer items than `limit`.

How the product `context` mode resolves:
- category page: the current category
- collection page: the current collection
- product page: the product's collection
- homepage: hidden

`related` reuses the existing related-products logic. `recently_viewed` renders an empty shell on the server; the browser fills it from the product IDs it saved, and the section stays hidden on the first visit. `most_wanted` is hidden until phase 3 provides demand data.

### Section library (11 types)

| Component | Fields beyond `header` | Covers mockup # |
|---|---|---|
| `section.product-showcase` | `source` (kind forced to `products`), `layout` `rail \| grid \| feature_list \| ranked`, `cardStyle` `standard \| collectible \| muted`, `featureImage` (feature_list only), `controls` `none \| budget \| chips`, `chips` navigation.link (max 8, chips only), `budgetPresets` JSON array of whole EGP amounts, validated on save (budget only), `action` `default \| notify_restock` | 3, 9, 10, 13, 17, 20; replaces `homepage.collection-section`, `homepage.product-section`, `homepage.latest-products` and `editorial.products` |
| `section.card-grid` | `source` (any kind; `manual` uses `items`), `items` shared.media-item (1–24, manual only), `layout` `rail \| grid \| shelf \| columns \| full`, `aspect` `portrait \| square \| landscape`, `textOverlay` bool | 1, 6, 15, 16, 19; replaces `homepage.banner-strip` (`layout = full`, one item) |
| `section.spotlight` | `badgeEn/Ar`, `bodyEn/Ar`, `points` shared.text-item (max 4), `media` shared.media-item (max 4), `source` (optional, products; when set, the media shows live products), `mediaLayout` `single \| tilted \| fan \| shelf`, `mediaSide` `start \| end`, `quoteEn/Ar`, `attributionEn/Ar`, `ctas` navigation.link (max 2) | 5, 12, 18 |
| `section.feature-strip` | `layout` `inline \| tiles`, `items` shared.text-item (2–6) | 4, 14 |
| `section.link-index` | `source` (kind `categories`, or `manual`), `navigation` bool (true = mirror the main menu), `groups` navigation.group (manual only) | 8 |
| `section.band` | `titleEn/Ar`, `bodyEn/Ar`, `code` (optional), `startsAt`, `endsAt`, `link`, `tone` `blue \| navy \| lime` | 11; also announcements with no code |
| `section.variant-board` | `source` (kind `products`, limit 1–6), `steps` shared.text-item (max 4), `cta` navigation.link | 2; works for any product with many variants, such as sets of singles |
| `section.form` | `bodyEn/Ar`, `listKey` (string, e.g. `drops`, `restocks`, `newsletter`), `buttonEn/Ar` | 7b; any future signup list |
| `section.customer-reviews` | none | customer reviews (SHOP-008); shows the published Customer Review entries, hidden while there are none |
| `editorial.faq` (existing) | add `entries` (relation to a new `faq-entry` collection type) beside the typed `items`; add it to the new dynamic zones; the storefront adds FAQPage JSON-LD | 7 |
| `slider.hero-slider` (existing) | unchanged | homepage hero |

Variant board data: missing-list sticker numbers are Medusa variants already (`card.variantId` and `card.number` in `missing-list-card-selector.tsx`). The board reuses that selector's logic, so no new data source is needed.

Form submissions store the email, the `listKey` and the page the shopper signed up from (collection or product, when present). `notify_restock` writes to the same store with `listKey = restocks`.

### Placing sections on pages

- **Homepage:** the `homepage.sections` dynamic zone accepts the 10 types. Existing entries stay valid until migrated.
- **Category, collection and product pages:** a new **Page Sections** collection type (`page-sections`), following the Listing Banner pattern:
  - `target` enum: `category`, `collection`, `product`, `all_categories`, `all_collections` or `all_products`.
  - `categoryId`, `collection` or `product`: the matching field, shown only for its target.
  - `slot` enum: `top` (above the listing grid or product details), `after_main` (below the grid or purchase area) or `bottom`.
  - `includeDefaults` bool, default true. When true, sections from the matching `all_*` entry for the same slot render after the specific entry's sections. When false, the specific entry replaces them.
  - `sections`: a dynamic zone with the same component list as the homepage.
- If several published entries match the same target and slot, the most recently published one wins, as with Listing Banner.

### Storefront rendering

- One section registry maps each `__component` to its renderer. It replaces the `renderSection` switch in `app/(shared-layout)/page.tsx` and is shared by the homepage, `ScopedListing` and the product page.
- Item sources resolve on the server (Medusa Store API for products, collections and categories; Strapi for blogs), using the page context. Results are cached and tagged `strapi:storefront-content`, and Medusa data revalidates on the existing two-minute interval. `recently_viewed` is the one browser-side mode.
- Renderers follow `DESIGN.md` and the mockup: navy-led, lime used sparingly, Arabic RTL, 44px targets, reduced-motion support.

### Migration and cleanup

- Delete `homepage.product-section` and `homepage.latest-products` now. They are not in the homepage dynamic zone and nothing renders them; remove their populate entries in `homepage.server.ts`.
- Move existing `homepage.collection-section` entries to `section.product-showcase`, then remove it from the homepage dynamic zone. `homepage.banner-strip` stays, shown in Strapi as Image Strip.
- `editorial.products` in blogs moves to `section.product-showcase` later; it stays valid until then.

### Phases

1. **Library on the homepage (data already exists):** the shared components, product-showcase (without `most_wanted` and `notify_restock`), card-grid, spotlight, feature-strip, link-index, band, variant-board, faq with `faq-entry`, the `contact` link kind, and the migration above.
2. **Page Sections type:** rendering on category, collection and product pages, including the `context`, `fromPage` and `related` modes.
3. **Backend-dependent features:**
   - email sending for drop alerts, and `notify_restock` on the same store (signups are already stored)
   - the `most_wanted` sort: aggregated missing-list order lines
   - the `best_selling` sort, if Medusa cannot return it without a custom endpoint

### Phase 1 as built

- Strapi: `shared.*` and `section.*` components, `faq-entry`, the `contact` link kind and the homepage dynamic zone as specified. `budgetPresets` is checked by a document-service middleware in `apps/cms/src/index.ts` on every create and update.
- Storefront: `src/components/sections/registry.tsx` maps each `__component` to its renderer (`Sections` takes a page context so phase 2 can reuse it); `src/lib/sections/item-source.server.ts` resolves item sources; links go through `getLinkResolver` in `storefront-navigation.server.ts`, which also adds `contact` (phone and email only) to the main menu.
- Recently viewed: the product page stores the last 10 product IDs in `localStorage` (`np:recently-viewed`); the homepage row loads them through a server action and stays hidden when the list is empty.
- Each renderer follows its mockup composition; the layout fields pick it:
  - card-grid: `rail` = album rail (#1, reels #19 when cards have `videoUrl`), `grid` + `textOverlay` = competition tiles (#15), `shelf` = one large story plus a side list (#6), `columns` = "start here" paths (#16), `full` = banner.
  - product-showcase: `feature_list` = drops tile plus status list (#3), `controls: budget` = budget slider and gift cards (#9), `cardStyle: collectible` = chase-card rail (#10), `cardStyle: muted` = "gone in a day" split (#17), `ranked` = numbered list split (#20), `rail`/`grid` = standard product cards.
  - spotlight: `mediaLayout` `fan` = Collector Disk panel (#5), `tilted` = pull of the week (#12), `shelf` = tinted shelf panel (#18), `single` = plain split.
  - feature-strip: `inline` = trust line (#4), `tiles` = help strip (#14).
  - Header `theme`: `dark` = navy band (sunken navy on the site's dark theme), `accent` = blue-tint panel.
- Every `section.*` component has an optional `name` (string, max 80): an internal label, never rendered on the site. CMS bootstrap sets it as each section's main field once (tracked in the core store key `sections-labelled-by-name`), so the dynamic-zone list reads "Card Grid Pick your album" instead of only the type. The demo seeder fills it from the heading.
- Every carousel uses the shared Embla `Rail` from `@tcg/ui-web` (`ProductCarousel` is built on it). `Rail` reads the text direction of the section around it, so Arabic carousels start at the right, scroll left and show their controls whenever slides overflow.
- Accessibility floor for sections: body text meets 4.5:1 (the blue promo band uses `secondary-600`; error text on navy uses the shared `danger-300` token); sticker numbers are at least 12px and wrap instead of being cut off; blue text and text hovers use `accent-600` on light bands and lime on dark bands; chips, presets, section text links and the slider handle give a 44px target; carousel slides announce "n of total" (`ofLabel`, Arabic "من"), and their controls sit on the start side, clear of the floating WhatsApp button; a section frame that renders its own heading is named by it (`aria-labelledby`); focus moves into a reel when it starts playing.
- Any section that shows a list of products, cards or pictures renders it as a carousel, never a wrapping grid: `grid` layouts (product-showcase, card-grid), "start here" columns, the budget gift list, the sold-out split and the spotlight cover shelf all use `Rail`/`ProductCarousel`. Fixed text lists (trust line, help tiles, FAQ, steps) and the sticker picker stay laid out in place.
- Section controls use `@tcg/ui-web` components, not native inputs: budget `Slider` and `ToggleGroup` presets, finder album `Select`, sticker numbers as a multiple `ToggleGroup`, `Input`/`Button` in the drop-alert form, `Button` for copy code, clear and add to cart.
- `LinkButton` variants each set their own border and hover: lime and navy brighten, ghost shows a 40% paper border and a light tint on hover, outline turns blue. The Collector Disk panel keeps a ghost CTA with an arrow (the lime "Coming soon" badge is its one emphasis).
- Promo band copy button: tries the Clipboard API, then a selection-based copy for in-app browsers that block it; if both fail it leaves the code selected and shows a press-and-hold hint. "Copied" (lime fill, announced by a status region) returns to "Copy code" after 2 seconds. The code chip is 56px tall with an even 6px inset around the 44px button.
- The finder (#2) is a compact board: the first 48 sticker numbers (one card-API page, its maximum) as tappable slots, a live count and total, and "Add to cart" through the cart's `addMany`; "See every number" opens the product page. When the numbers fail to load, the board announces it and offers Try again. It reuses the missing-list card API, not the product-page selector, so the homepage keeps a single `h1`.
- `editorial.faq` has optional `introEn/Ar`, shown under the heading.
- Album tiles from a collections source carry a "Missing list" tag when the collection sells one (one cached product read per tile, marked `shortcut:`) and the collection's `metadata.description` as subtitle.
- Chase cards (#10) show the product subtitle as the trait label.
- A `category` product source includes the category's enabled sub-categories (products usually sit in leaf categories such as "Football Cards Tins").
- Drop alerts: `section.form` stores signups in the private `drop-alert` collection type (email, `listKey`, scope = the collection or product page it was made on, locale) through a storefront server action with email validation, a honeypot field and a per-visitor rate limit. Strapi exposes only `create`, ignores duplicates and returns no data. The form renders only when `PUBLIC_WEB_STRAPI_ALERTS_TOKEN` is set (a custom API token with just Drop Alert → create). A form placed right after a FAQ joins it, in the FAQ's left column, as in the mockup. Sending the emails is still phase 3; editors read and export signups in the Strapi admin.
- Product sources apply attribute `filters` through the search index, with the same rules as `/shop`: values of one attribute widen, different attributes narrow.
- Image Strip (`homepage.banner-strip`) is a full-width image to place between any two homepage sections: `image` (required, e.g. 1600×230), optional `mobileImage` shown below 768px, and optional `link` (`navigation.link`). With a valid link the whole strip is clickable, and the link label is its accessible name. The height is fixed whatever the image's proportions: 200px from 1280px wide, 160px from 1024px, 112px from 768px; on phones 144px with a `mobileImage`, else 56px. Images fill the strip, are cropped from the center and load lazily.
- `offer` narrows a product source and combines with its other settings:
  - `offers`: products with any Medusa Deal value or a variant discounted by an active sale price list, as in `/shop?attr=deal:Sale&attr=deal:Bundle&attr=deal:Clearance` (SHOP-002). If `filters` already pick Deal values, only those count.
  - `promotion`: products with a live promotion from `GET /store/promotion-badges`: automatic, or a code promotion marked `show_on_storefront`.
  - `promo_code`: only those with a live advertised code promotion (`hasCode`). Codes are never sent. Private codes and order or shipping promotions list no products.
- With `filters` or `offer` set, a source searches its whole store, collection or category instead of the newest 48 products, available products first, then newest. It uses the 60-second listing cache. A section with no match is hidden.
- `price_asc` and `price_desc` both list products without a price last.
- Known limits, marked `shortcut:` in code:
  - `related`, `best_selling` and `most_wanted` hide their section until phases 2 and 3
  - `variant-board` shows missing-list products only, because it reuses `MissingListCardSelector`
- UI strings in the new renderers are inline EN/AR pairs, like the existing editorial components, not `packages/locale`.

- Deploy the CMS before the storefront when a section type is added: Strapi rejects a homepage query that names a component it does not have, and the homepage then shows its unavailable message. After the first deploy with `section.customer-reviews`, add the section to the Homepage and publish; reviews no longer show by default.

### Demo content

`apps/cms/scripts/seed-page-sections-demo.mjs` reads the store's categories and products, picks each section's category by what it actually holds (missing lists, upcoming, sold out; with a warning when it falls back), and builds one demo section for each mockup section, #7b included: 20 by default, 21 when `DEMO_VIDEO_URLS` holds real reel links for "Watch the openings". It resolves categories by name and the help-strip phone and email from the target store's Medusa (`/store/support-contact`).

- Run from `apps/cms` with the target environment's CMS database and Medusa settings.
- `node scripts/seed-page-sections-demo.mjs --preview` prints the content.
- `SEED_DEMO_DATABASE=<CMS_DATABASE_NAME> node scripts/seed-page-sections-demo.mjs --draft` creates two shared FAQ entries (published) and writes the sections into the **Homepage draft**. The published homepage is unchanged; review the draft in Content Manager, then publish or discard it.
- It refuses to write when `SEED_DEMO_DATABASE` does not match the database name, and when the draft already holds unpublished changes (override with `--force`).
- Placeholders to replace before publishing: the `PULL10` promo code, the sample "Pull of the week" story, and the "Not just football" copy.

### Open decisions

- Should `band.code` come from a new `global::medusa-promotion` picker instead of typed text, so expired codes hide automatically?
- Can Medusa return best-selling products from the Store API, or does `best_selling` need a custom endpoint?
- Is the Banner content type used outside `slider.hero-slider`? If not, the hero could become a card-grid layout too.
- The business must confirm the delivery, payment and authenticity claims used in the feature strip and FAQ.

## Acceptance and verification

- Every section type can be added, saved and published in the Homepage and Page Sections dynamic zones in the Strapi admin, and editors only see the fields that apply to the chosen layout and source kind.
- The same component, for example `section.product-showcase`, renders on the homepage with a manual source and on a category page with the `context` mode, each showing that page's products and live Medusa prices.
- `section.card-grid` renders albums from a collections source, competitions from a categories source and posts from a blogs source without code changes.
- A Page Sections entry with `target = all_categories` appears on every category page. A specific category entry with `includeDefaults = false` replaces it for that category only.
- An empty source hides its section. A Medusa outage shows the existing localized unavailable state, not a broken layout.
- `budgetPresets` rejects anything that is not a list of whole numbers when the entry is saved.
- With the `i18next=ar` cookie, every homepage carousel whose slides overflow shows its controls, and Next reveals later slides without empty space.
- English and Arabic text render with the correct direction. Missing Arabic text falls back to English.
- FAQ sections produce valid FAQPage structured data; editing a `faq-entry` updates every page that uses it.
- Publish, unpublish and delete webhooks expire the cached sections.
- Add a Product Showcase with `mode` `all` and each `offer` value; verify it lists only matching products, including ones outside the newest 48. Add `filters` Release: `Coming Soon` and verify only those products show. Verify a section with no match is hidden.
- Add an Image Strip between two sections with both images and a link; verify the desktop and phone images, the link target and the keyboard focus ring. Verify a strip without a link is a plain image, and a portrait image keeps the fixed height.

## UI Page Used

- `/` (homepage)
- `/categories/{handle}`
- `/collections/{handle}`
- `/shop/{handle}`
- Strapi admin: Content Manager → Homepage, Page Sections, FAQ Entry

## Backend API Route Used

- Strapi REST: `GET /api/homepage`, `GET /api/page-sections` (proposed), `GET /api/blogs`, `GET /api/faq-entries` (proposed)
- Medusa Store API: `GET /store/products`, `GET /store/collections`, `GET /store/product-categories`, existing related-products lookup; for `offer` and `filters`: `POST /store/search`, `GET /store/product-attributes?values=true`, `GET /store/promotion-badges`
- CMS admin pickers: `GET /medusa-collections/collections`, `/categories`, `/attributes`
- Phase 3, not yet designed: form subscriptions, missing-list demand

## Related Files

- docs/mockups/homepage-sections.html
- docs/mockups/cms-sections.html
- apps/cms/src/api/homepage/content-types/homepage/schema.json
- apps/cms/src/api/listing-banner/content-types/listing-banner/schema.json
- apps/cms/src/components/homepage/collection-section.json
- apps/cms/src/components/homepage/banner-strip.json
- apps/cms/src/components/editorial/faq.json
- apps/cms/src/components/editorial/products.json
- apps/cms/src/components/navigation/link.json
- apps/cms/src/components/navigation/group.json
- apps/cms/src/index.ts
- apps/cms/src/admin/app.tsx
- apps/cms/src/components/shared/section-header.json
- apps/cms/src/components/shared/item-source.json
- apps/backend/src/lib/promotion-badges.ts
- apps/cms/src/components/shared/media-item.json
- apps/cms/src/components/shared/text-item.json
- apps/cms/src/components/section/product-showcase.json
- apps/cms/src/components/section/card-grid.json
- apps/cms/src/components/section/spotlight.json
- apps/cms/src/components/section/feature-strip.json
- apps/cms/src/components/section/link-index.json
- apps/cms/src/components/section/band.json
- apps/cms/src/components/section/variant-board.json
- apps/cms/src/components/section/form.json
- apps/cms/src/components/section/customer-reviews.json
- apps/cms/src/api/faq-entry/content-types/faq-entry/schema.json
- apps/cms/src/api/faq-entry/controllers/faq-entry.ts
- apps/cms/src/api/faq-entry/routes/faq-entry.ts
- apps/cms/src/api/faq-entry/services/faq-entry.ts
- apps/cms/src/api/drop-alert/content-types/drop-alert/schema.json
- apps/cms/src/api/drop-alert/controllers/drop-alert.ts
- apps/cms/src/api/drop-alert/routes/drop-alert.ts
- apps/cms/src/api/drop-alert/services/drop-alert.ts
- apps/cms/scripts/seed-page-sections-demo.mjs
- packages/strapi-client/src/generated/types.ts
- packages/strapi-client/src/generated/client.ts
- apps/public-web/app/(shared-layout)/page.tsx
- apps/public-web/src/lib/cms/homepage.server.ts
- apps/public-web/src/lib/catalog/homepage-product-data.ts
- apps/public-web/src/lib/sections/item-source.server.ts
- apps/public-web/src/lib/sections/recently-viewed-actions.ts
- apps/public-web/src/components/sections/registry.tsx
- apps/public-web/src/components/sections/shared.tsx
- apps/public-web/src/components/sections/product-showcase.tsx
- apps/public-web/src/components/sections/product-tile.tsx
- apps/public-web/src/components/sections/budget-filter.tsx
- apps/public-web/src/components/sections/recently-viewed.tsx
- apps/public-web/src/components/sections/card-grid.tsx
- apps/public-web/src/components/sections/video-card.tsx
- apps/public-web/src/components/sections/spotlight.tsx
- apps/public-web/src/components/sections/feature-strip.tsx
- apps/public-web/src/components/sections/link-index.tsx
- apps/public-web/src/components/sections/band.tsx
- apps/public-web/src/components/sections/copy-code.tsx
- apps/public-web/src/components/sections/variant-board.tsx
- apps/public-web/src/components/sections/finder-board.tsx
- apps/public-web/src/components/sections/signup.tsx
- apps/public-web/src/components/customer-reviews/index.tsx
- apps/public-web/src/components/sections/signup-form.tsx
- apps/public-web/src/lib/sections/alert-actions.ts
- apps/public-web/src/lib/catalog/homepage-product-queries.ts
- .env.example
- apps/public-web/src/components/sections/faq.tsx
- packages/ui-web/src/components/patterns/rail/index.tsx
- packages/ui-web/src/tokens.css
- packages/ui-web/src/components/patterns/product-carousel/index.tsx
- packages/ui-web/src/components/radix/select/index.tsx
- packages/ui-web/src/components/radix/toggle-group/index.tsx
- packages/ui-web/src/components/radix/slider/index.tsx
- apps/public-web/src/lib/catalog/storefront-navigation.server.ts
- apps/public-web/src/components/homepage-product-section.tsx
- apps/public-web/src/components/missing-list-card-selector.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/scoped-listing.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/page.tsx
- docs/prds/storefront/shop-008-manage-storefront-content.md

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
