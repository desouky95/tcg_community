# SHOP-003: View product


## Outcome and scope

A shopper can inspect a product before purchase.

## Requirements

- Product pages (not previews) show a "Customer reviews" section above the related row: average rating, review count and the newest 50 approved reviews with stars, title, text, date and the customer's first name only. If reviews fail to load, the section is hidden and the product still shows.
- A signed-in customer with a non-canceled, non-draft order for the product can send one review: 1–5 stars, an optional title (120 characters) and 2–2,000 characters of text. It is saved as pending and shows only after an admin approves it. A customer has one pending or approved review per product; a rejected review can be replaced. Guests see a sign-in link that returns to `#reviews`; customers who did not buy the product see why they cannot review. Guest orders cannot be reviewed.
- Reviews are stored and moderated by `@alphabite/medusa-reviews` (Medusa Admin → Reviews). Its own store routes (`/store/reviews*`, `/store/products/reviews`) return 404, because they list unapproved reviews and accept uploads from guests. Review images are not supported.
- Before the plugin's tables exist (`review`, `review_settings`, created by `medusa db:migrate`), the section stays hidden.

- Product pages redirect signed-in shoppers with unverified email to /verify-email and preserve the requested product URL.

- Referenced application configuration reads root `.env` names directly: `BACKEND_*`. See [shared environment guidance](../_shared/deployment-and-recovery.md).

- Use the native Medusa product type (`product.type.value`) for availability: `Coming Soon` disables purchasing and quantity controls; `Pre-order` labels the purchase action and explains that shipping occurs when available. Pre-orders retain normal pricing, region, and inventory validation; enable variant backorders in Medusa Admin when accepting orders without stock. Missing-list products marked Coming Soon use the non-purchasable product detail panel.

- Medusa search and workflow integrations retain typed query and logger dependencies during production builds.

- Show product images, description, selected variant, region-calculated price and availability from Medusa. Product IDs and handles both resolve; unknown products return 404.
- Product pages emit Open Graph and Twitter metadata (title, description, canonical URL, product thumbnail and gallery images as absolute URLs) so links shared on Facebook, X and WhatsApp show a product preview.
- `/shop/<product ID>` redirects with HTTP 308 to `/shop/<handle>` and keeps query parameters. Product links use the handle; search suggestions and the wishlist still use IDs and follow the redirect. An unknown ID or handle returns HTTP 404 with `app/not-found.tsx`, except while a `product_preview` cookie is set, when the page decides. An unreachable Medusa falls through to the product page. In-app navigations skip the handle check.
- When `NEXT_PUBLIC_STOREFRONT_URL` is set, product pages include schema.org `Product` JSON-LD with the displayed price and stock: one `Offer` per priced variant (variant name when there are several, `sku`, per-variant availability, item condition), the product's attributes as `additionalProperty`, and the product's first category. Item condition is `NewCondition` when the product has no `condition` attribute or it is "New", otherwise `UsedCondition`. Missing-list products keep a single `AggregateOffer` because they carry one variant per card. Pre-order products use `PreOrder`. Coming Soon and unpriced products have no `Product` JSON-LD.
- Product titles read `<title> – Buy in Egypt | Next Pull` when that fits in 60 characters, otherwise `<title> | Next Pull`. The meta and social description is the product description on one line, cut at a word near 160 characters with `…`; a blank description falls back to `Buy <title> (<first category>) at Next Pull, an Egypt-first home for collectors.`
- The visible product title is the page's only `h1` (the missing-list selector's title on missing-list products). The storefront mega-menu group labels and the cookie notice title are labelled text, not headings.
- Each product has a 1200×630 JPEG share card (`opengraph-image.tsx`, used for `og:image` and `twitter:image`): the product thumbnail (or first image) whole on the left, and on the right the Next Pull mark, first category, title, lowest price (`From` when variant prices differ; `Coming soon` for Coming Soon products) and the storefront host, set in Sora (400 and 600, fetched as TrueType from Google Fonts once per server process; the card falls back to next/og's default font and retries next time if that fails). `sharp` converts AVIF and WebP uploads, which next/og cannot draw, and re-encodes the card as JPEG to stay under WhatsApp's ~300 KB preview limit. The card is cached for one day because it shows the price. In dev, Medusa image URLs are read through `PUBLIC_WEB_MEDUSA_INTERNAL_URL`. A missing photo still yields a branded card; an unknown product returns 404.
- When Medusa is unreachable, the "Product unavailable" page is `noindex, follow`.
- Each product view (not previews) stores the product ID at the front of `localStorage` `np:recently-viewed`, keeping the last 10, for the "Recently viewed" section of [SHOP-012](shop-012-compose-page-sections.md). Private mode or full storage leaves the list empty.
- `robots.txt` blocks only `/api/`. Product URLs with listing query parameters stay crawlable; their canonical points to the clean URL.
- Request `+variants.metadata` with product details so Medusa Variant Images can read per-variant image metadata.
- Present product images in a swipeable gallery with a selectable, horizontally scrollable thumbnail strip. Size the gallery to keep the image and thumbnails together in the initial viewport when space permits.
- The first gallery image loads with high priority and the rest lazily; gallery and thumbnail images are resized copies served through `next/image`.
- Group the product title and purchase controls beside the gallery on wide screens and below it on smaller screens; place the full description after the purchase controls.
- Display a nonempty product description with its line breaks; omit the section when the description is blank.
- Keep the space between the gallery and product information consistent as the gallery resizes with the viewport.
- Card details: attribute values set in Medusa Admin show as a list between the purchase controls and the description, one row per attribute, ordered by attribute rank and labelled with the attribute label. Every value links to `/shop?attr=<handle>:<value>`. The heading is "Card details" for products in a category whose handle ends in `singles`, otherwise "Product details". `trait` values show as linked badges under the title instead of a row; `release` and `deal` are selling attributes and never show. No values means no section. Labels and values show as stored, in one language. Not shown on missing lists. If the attributes request fails, the page renders without them.
- Card condition uses one scale, best to worst: Mint, Near mint, Excellent, Very good, Good, Poor (`card-conditions.ts`). Singles store the label as their `condition` attribute; `card_sale_item.condition` stores the key.
- Below desktop width, a fixed bottom bar with the unit price, the chosen variant (when there are several) and quantity (above 1), and the add-to-cart action shows once the shopper scrolls down past the page's add-to-cart button. It does not show while that button is still further down the page. Add-to-cart errors show in it too. On phones it sits directly above the tab bar, which stays usable; the WhatsApp button and footer make room for both. It never shows for unavailable, unpriced, Coming Soon or draft-preview products.
- Allow a valid in-stock or backorderable variant and quantity to be added to the region-matched cart, with pending and recoverable error states.
- Only products with Medusa `metadata.type === "missing_list"` replace the standard purchase panel with a searchable, paginated card selector. Card identity uses missing-list variant metadata; price uses the variant's Medusa EGP calculated price (the same price the cart charges, including sale price lists) and availability is stocked minus reserved quantity at the list's stock location, matching cart checks. Card images come only from Collector Disk: the catalog card's `image_url`, else the card number on a paper tile. `next/image` resizes them for `https://api.next-pull.com/api/v1/cards/*/image`. Other API hosts, such as local dev, get the original file. Variant thumbnails are ignored. Cart lines keep Medusa's line-item thumbnail (variant, else product thumbnail), so the cart drawer and checkout can differ from the album.
- The purchase panel and missing-list card tiles strike through the pre-sale price when a sale price list applies, and show the live automatic promotion label with its end date (e.g. `20% off · Members only · Ends Dec 14`). The numbers view puts the same details in the tile tooltip. See SHOP-002 for the badge rules.
- Sort cards by their API checklist order; use card number when no linked checklist order is available. A search ranks an exact card-number match first, then number-prefix matches, then the rest.
- Offer a view toggle between two ways to pick, sharing one selection: **Card grid** (search, All / In stock / Selected filters, pagination with Previous, Next and a page picker listing each page's card range (choosing a page scrolls to the top of the card grid), exact-match hint; stock shows only In stock or Sold out, never a remaining count) and **Enter numbers** (paste or type numbers, ranges and quantities; each resolves to found, sold out or not in set, with one action to select every found sticker; plus an album of number tiles with no pagination and a "Group by" (Auto · Section · Type) toggle using the same grouping as the collection tracker (`@tcg/ui-web/lib` `groupCards`). It defaults to Section for sticker albums and Type for card sets (the checklist kind from the API, sticker when unknown); the choice is remembered in `localStorage` per kind (`missing-list-group-by:sticker`, `missing-list-group-by:card`). Section uses the catalog card's checklist section such as Mexico or Stadiums, falling back to the number prefix when a card has no section; Auto's section sub-groups show as flat "Set · Section" headings. Tiles drop the section's main prefix (MEX12x shows as 12x) and keep other numbers in full (CC-EU5).
- The numbers view works for any missing-list set without per-set configuration. Pasted tokens are matched against that set's own card numbers before any range or quantity reading, so every numbering style resolves: plain (`1`), prefixed (`MEX12`), suffixed variants (`MEX12x`), hyphenated (`CC-EU5`, `ESP-J10`) and letter codes (`RJ`). Ranges need the same prefix on both ends (`MEX2-MEX6`, `MEX2-6`, `1-20`, `CC-EU1-CC-EU3`), may be reversed or run past the set, and only add numbers that exist; checklist order is never used for ranges. Quantities use a trailing `x`, `×` or `*` (`MEX14x2`, or `×2` after a number). The hint and placeholder examples are built from the set's own numbers. A grouping that yields a single group shows it as "All stickers" (or "All cards" for card sets).
- The first 24 cards stream with the product page, so they show before the page script loads; if that load fails, the grid requests them itself and shows its error state with Try again. The cards endpoint loads prices and stock only for the cards it returns (all cards for `album=1` and `in_stock=1`) and reads them live. The checklist (order, section, type, image) is reused for up to five minutes.
- The missing-list cover is a resized copy served through `next/image`.
- The numbers view code loads when the shopper first switches to it, with a "Loading numbers…" state; the card grid is the default view.
- Grid cards show the card image (72×96) and price; grid cards, the album peek and selection tray rows show the card's checklist section as a small tag when it has one. Album tiles are 3:4 and show the number and price with its currency, dropping ".00" on whole amounts (e.g. `EGP 20`; sold-out tiles show no price). On phones, when any card in the set has an image, the album uses four columns of 3:4 tiles and each tile shows the card image with the number as a chip, the price on a strip along the bottom (navy and lime when picked, "Sold out" when unavailable) and the promotion label just above the price strip; cards without an image keep the number tile. On phones, group headings stay pinned while scrolling so the section is always visible, and the Group by buttons are 44px tall. Tapping a tile picks it everywhere. Sold-out tiles cannot be picked but still open the desktop peek and the phone sheet (they use `aria-disabled`, not `disabled`, which would block pointer events). On desktop, hovering or focusing a tile opens a peek with the image, section, number, name, price and stock. On phones, pressing and holding a tile opens a bottom sheet with a large image, section, number, name, price, stock, and Pick sticker or quantity and Remove. A dismissible tip ("Tap a sticker to pick it. Press and hold to see its details.") shows above the album on phones until dismissed or the first sheet opens, remembered in `localStorage` (`missing-list-album-hint-dismissed`). The album intro also always says "Press and hold a sticker to see its details." on phones ("Hover a number to see the card." on desktop), so the gesture stays discoverable after the tip is dismissed. Album images come from the catalog card images, which the route already loads with the collection's cards.
- The selection tray lists each picked sticker in a two-line row: a 40×54 thumbnail; the card number and name (up to two lines) with a remove action; the section tag and unit price ("EGP 20 each"); then a quantity stepper and the line total. Prices in the tray rows and album tiles drop ".00" on whole amounts. The list scrolls on its own only on desktop, where the tray sits beside the album; on phones it shows in full. Below the list are the estimated total and a visible add-to-cart action. Below desktop width a fixed bottom bar keeps up to three picked thumbnails, the count, total and add action in reach.
- Allow multiple available cards to be selected with per-card quantities, show an estimated selection total, and add selected variants as separate cart line items. Revalidate price and stock during cart addition; report partial failures with each card's reason and retain failed selections. List-load errors and add-to-cart errors are reported separately so one never hides the other.
- Place the quantity input and its decrement and increment controls beside the add-to-cart action when space permits, respecting quantity and inventory limits.
- Draft preview: the Medusa Admin product details "Preview on storefront" button opens `/api/preview?token=…` in a new tab. The token is an HMAC (`BACKEND_JWT_SECRET`) of the product ID and a 15-minute expiry, minted by `POST /admin/products/:id/preview-link` against `BACKEND_STOREFRONT_URL`. The storefront validates it with the backend, enables Next.js draft mode, stores the token in an httpOnly `product_preview` cookie and redirects to `/shop/<handle>`. When the store API does not return the product, the page loads it through `GET /store/product-preview`, which re-checks the token on every render. Preview pages show a Preview banner with an Exit preview link (`/api/preview` without a token clears draft mode), are `noindex` (so their JSON-LD is ignored), and disable add to cart and wishlist. Draft missing-list products show their card grid and numbers view: the storefront cards proxy forwards the `product_preview` cookie as `preview_token` (dropping any token from the browser's query), and the backend cards route accepts a valid token for that product regardless of status or sales channel. The selection tray's add-to-cart stays disabled in preview.
- Authorized administrators can append an AVIF image (up to 10 MB) through the product details widget while retaining existing media.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.

- Medusa product and variant changes synchronize to Strapi by Medusa ID with unique product handles and retryable failures. Prices and inventory remain in Medusa.

- The product page shows the shared `Breadcrumbs` (`@tcg/ui-web`): Home › Shop › the ancestors of the product's deepest enabled category › that category › product title, every ancestor linked and the title last with `aria-current="page"`. Opened from a collection page (`?collection=<handle>`, when the product belongs to it) the trail is Home › Shop › collection › title; opened from a category page (`?category=<handle>`) it uses the product's deepest category inside that category. Unknown or unrelated values fall back to the deepest category. Products without an enabled category show Home › Shop › title. Below `sm` the middle collapses to "…" and long names truncate. The page renders a schema.org `BreadcrumbList` JSON-LD with absolute URLs from `NEXT_PUBLIC_STOREFRONT_URL`. Product detail requests `*categories` (Medusa ignores `+categories.id`); the trail reuses the cached filter options.
- The storefront caches the region lookup with the hours profile. Product detail (including price and stock) is cached per product and region for 5 minutes (stale after 1 minute, expired after 1 hour) under the `medusa:products` tag, so Medusa product, attribute, variant, price-list and inventory events refresh it at once. A failed attributes read is the exception to the next rule: it is cached as "no details" until the next refresh. Failed Medusa reads are not cached, and draft previews bypass the cache.

- Below the product (and below the missing-list selector), a "You may also like" carousel shows up to 8 other products. One `/store/search` request runs ranked queries, each excluding the current product: same `player` attribute, then the same collection, then the same `team` attribute, then any shared category. The current product's attributes, collection and categories come from its search index document. Results keep that rank order, lose duplicates, and are loaded with regional price and stock through `GET /store/products`. Sold-out products show only when fewer than 4 in-stock products match. The row streams inside `<Suspense>` and is cached for 5 minutes per product. A search failure, a product missing from the index, or no matches hides the row, never the product. Draft previews have no row. Cards reuse the homepage collection carousel (`ProductRow`).

- The missing-list grid, entered-number matches, and album tiles use compact blue labels for advertised promotions. Buy X Get Y shows Buy, Gift, or Buy / Gift; other promotions show their short label (e.g. `10% off`). Code promotions add "With code" to the terms. The grid prints the offer terms next to the label, and the compact number views carry them in the accessible label.

## Acceptance and verification

- Reviews: verify a guest gets HTTP 401 on posting; a customer without an order, or with only a canceled order, gets 403; a second review gets 422; pending and rejected reviews never show; an approved review shows with the average; and the plugin's own store routes return 404. Verified on a throwaway database, with the form submitted in the browser. The Medusa Admin Reviews screen was not opened; its API was used.
- On phones, verify trait badges, picker toggles and Clear search give a 44px tap target.
- Manually verify Coming Soon with positive stock cannot be purchased, Pre-order with stock or enabled backorders can be purchased, and ordinary products retain existing behavior. Verify missing-list products with either type.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.
- From a draft product in Medusa Admin, verify Preview on storefront opens the product with the Preview banner, `noindex` and add to cart disabled; an expired or edited token returns 404 from `/api/preview` and the page 404s once the token expires; Exit preview returns to `/shop` and the draft 404s again; published products are unaffected. On a draft missing-list product, verify the card grid, filters and numbers view load in preview, add to cart is disabled, and `/store/missing-lists/:id/cards` still 404s for the draft without a valid token.
- Verify the product page HTML includes `og:image` and `twitter:image` pointing at the product's `opengraph-image` (1200×630 `image/jpeg`, under 300 KB), that AVIF, WebP and PNG product photos all appear whole on the card, and that the Facebook Sharing Debugger shows the card after a re-scrape.
- Verify `/robots.txt` no longer blocks `/shop/*?`, a product without a description gets the fallback meta description, the unavailable page has `noindex`, and a multi-variant product shows one `Offer` per variant in the Rich Results Test.
- Open `/shop/<unknown handle>` and `/shop/prod_<unknown>` and verify HTTP 404.
- Open `/shop/<product ID>?category=<handle>` and verify a 308 to the handle URL with the query kept. Validate in-stock, sold-out, Pre-order and missing-list pages in the Rich Results Test against the displayed price, and confirm Coming Soon has no `Product` JSON-LD.
- Verify gallery selection, swipe and keyboard interaction, unavailable images, and zero, one, or many images across mobile, desktop, and short landscape viewports.
- Verify the product and purchase information remains readable and usable with long titles and descriptions, multiple variants, and unavailable products at desktop and mobile sizes.
- Verify populated, multiline, empty, and whitespace-only product descriptions.
- On a missing-list product in a nested category, a product without categories and a product with a long title, verify the breadcrumb trail and links at desktop and phone widths, `aria-current="page"`, opening the same product from a collection page and from a category page shows that listing in the trail, and that the `BreadcrumbList` JSON-LD passes the Rich Results Test. Verified by typecheck only; local API hosts did not resolve.
- Verify the gallery and information remain evenly spaced on wide and short viewports and after resizing.
- With player, team, season and condition set, verify the rows, their filter links, multiple values in one row, trait badges, and that a product with no attributes shows no section. Verified locally on a sealed product with several attributes; the "Card details" heading was not checked on a real single.
- On a phone, open a product and verify no bar while add to cart is below the fold; scroll down past it and the bar appears above the tab bar; scroll back up and it goes. At the page end the footer stays readable. Verify adding from the bar, quantity above 1, and no bar for Coming Soon. Verified locally.
- Verify quantity entry and stepper controls at their minimum and inventory limits, when changing variants, and when adding to cart.
- On a single with a player, a sealed product with a collection, a missing list and a product with no attributes, verify the related row order (player, collection, team, category), that the current product never appears, that sold-out items fill only rows with fewer than 4 in-stock matches, and that stopping search hides only the row. Verified locally on an indexed product (category fallback); the local search index held 9 of 47 products, so products missing from it showed no row.
- Verify Collector Disk image and no-image cards (a variant thumbnail alone shows no image) in the grid, album peek (desktop hover and keyboard focus), phone image tiles, pinned group headings, the press-and-hold sheet (pick, quantity, remove, sold out) and the dismissible tip, selection tray, mobile bottom bar, cart drawer and checkout summary on mobile and desktop; cards without a section show no tag.
- Verify pasting on sets with different numbering styles (prefixed, plain numbers, hyphenated codes, variants such as `MEX12x`) and on a set with no catalog sections.
- In light and dark themes, verify the selected option of the view, stock and Group by toggles is readable (at least 4.5:1).
- Verify the view toggle keeps the selection, pasted numbers with ranges, quantities, sold-out and unknown numbers, album tile picking, the mobile bottom bar, and the In stock / Selected filters.
- With a sale price list and an automatic promotion on one variant, verify the product page and a missing-list card show the label, end date and struck-through price. Verified locally in the browser.
- Check purchase-only, gift-only, either-role, and unrelated cards in the grid, entered-number matches, and album tiles. Verify ordinary advertised discounts show offer labels.
- Verify missing-list classification, search by card number/name, pagination and the page picker with selections retained, optional catalog images, unavailable cards, estimated totals, batch cart addition, stale stock, partial failure, and retry behavior at mobile and desktop sizes.

## UI Page Used
- Medusa Admin product details — AVIF upload widget.
- Medusa Admin product details — storefront preview widget.
- `apps/public-web/app/api/preview/route.ts` — starts and exits draft-mode previews.
- `apps/public-web/app/(shared-layout)/(store)/shop/[handle]/page.tsx`
- `apps/public-web/src/components/missing-list-card-selector.tsx`
- `apps/public-web/src/components/missing-list/` — grid view, numbers and album view, paste parser (`parse-numbers.ts`), selection tray, shared helpers.

## Backend API Route Used

- `GET /store/product-reviews/:id` — approved reviews, `average`, `count`, and `viewer` (`eligible`, `pending`, `reviewed`, `not_purchased`, or null without a customer token).
- `POST /store/product-reviews/:id` — customer token required; creates a pending review.
- `GET /admin/reviews` and `POST /admin/reviews/status` — plugin moderation routes.
- `GET /api/v1/account/commerce/token` — Medusa customer token for the signed-in shopper.
- `GET /api/v1/auth/me` supplies the signed-in shopper’s email verification status.

- `GET /api/commerce/customer` initializes checkout CSRF through the storefront before the background customer-link POST.
- `POST /admin/products/:id/preview-link` — signed 15-minute storefront preview URL for any product status.
- `GET /store/product-preview?token=&region_id=` — product of any status for a valid preview token, with regional price and total inventory.
- `POST /admin/products/:id/avif` — authenticated AVIF upload and product media update.
- `GET /store/products`, `GET /store/regions`, `POST /store/carts` and `POST /store/carts/:id/line-items` — product details, regional pricing and add to cart.
- `GET /store/missing-lists/:product_id/cards` — accepts `preview_token` (admin preview token for that product) to serve draft or other-channel missing lists. Validated, searchable missing-list variants with optional catalog imagery. `in_stock=1` keeps purchasable cards only; `album=1` returns every card for the numbers view. `image` is the Collector Disk card image (catalog `image_url`, from the collection cards call), else null. Each card carries its catalog `section` and `type` (null when the catalog has none or reports "-"); the response carries `kind` (`sticker` | `card`, from the catalog checklist type, `sticker` when unavailable). Each card also carries `originalPrice` (pre-sale price, or null) and `promotion` (advertised promotion badge with optional `role`, or null).
- `GET /store/products/:id/attributes` — attribute values (`value`, attribute `handle`, `label`, `rank`) of a published product in the key's sales channels; 404 otherwise. `GET /store/product-preview` returns the same values on the product.
- `GET /store/promotion-badges` — promotion labels for the purchase panel.
- `POST /store/search` — the current product's index document and the ranked related-product queries.
- `POST /api/commerce/customer` checks the Adonis session and links the signed-in shopper's account in the background using the browser's CSRF header.

## Related Files

- apps/backend/medusa-config.ts
- apps/backend/package.json
- apps/backend/src/api/middlewares.ts
- apps/backend/src/api/store/product-reviews/[id]/route.ts
- apps/backend/src/api/store/product-reviews/validators.ts
- apps/backend/src/lib/product-reviews.ts
- apps/backend/src/workflows/create-product-review.ts
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/_components/product-reviews.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/_components/review-form.tsx
- apps/public-web/src/lib/catalog/product-reviews.server.ts
- apps/public-web/src/lib/catalog/review-actions.ts
- apps/public-web/src/lib/commerce/customer-auth.server.ts
- packages/ui-web/src/components/patterns/star-rating/index.tsx
- `apps/public-web/proxy.ts` applies the storefront verification redirect.
- apps/public-web/proxy.ts also redirects product ID URLs to the handle and returns 404 for unknown products.
- apps/public-web/app/not-found.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/listing-product-link.tsx
- apps/public-web/src/lib/catalog/product-handle.server.ts
- apps/public-web/src/lib/catalog/product-json-ld.ts
- apps/public-web/app/robots.ts
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/opengraph-image.tsx
- apps/public-web/package.json (`sharp`)
- apps/public-web/src/components/missing-list-card-selector.tsx
- apps/public-web/src/components/cookie-notice.tsx
- packages/ui-web/src/components/next/storefront-navigation/index.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/commerce-customer-link.tsx
- apps/backend/src/workflows/hooks/product-availability.ts
- apps/backend/src/api/store/missing-lists/[product_id]/cards/route.ts
- apps/backend/src/modules/card-catalog/types.ts
- packages/ui-web/src/lib/card-grouping.ts
- packages/ui-web/src/components/patterns/breadcrumbs/index.tsx
- apps/public-web/src/lib/catalog/shop-data.server.ts
- apps/backend/src/lib/promotion-badges.ts
- apps/public-web/src/components/sale-price.tsx
- apps/public-web/src/lib/catalog/promotion-badges.server.ts
- apps/public-web/src/components/missing-list/shared.tsx
- apps/public-web/src/components/missing-list/grid-view.tsx
- apps/public-web/src/components/missing-list/page-size.ts
- apps/public-web/src/lib/catalog/missing-list-cards.server.ts
- apps/backend/src/modules/card-catalog/service.ts
- apps/public-web/src/components/missing-list/numbers-view.tsx
- apps/public-web/src/lib/catalog/product-detail.server.ts
- apps/public-web/src/lib/catalog/product-facts.ts
- apps/public-web/src/lib/catalog/medusa-cache-tags.ts
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/_components/product-facts.tsx
- apps/public-web/src/components/bottom-dock.tsx
- apps/public-web/app/(shared-layout)/layout.tsx
- packages/ui-web/src/components/next/public-shell/index.tsx
- apps/backend/src/api/store/products/[id]/attributes/route.ts
- apps/backend/src/lib/product-attribute-fields.ts
- apps/backend/src/subscribers/revalidate-storefront.ts
- apps/backend/src/modules/collection-sale/card-conditions.ts
- apps/backend/src/modules/collection-sale/migrations/Migration20261224210000.ts
- apps/backend/src/migration-scripts/seed-product-conditions.ts
- docs/mockups/single-card-details.html
- apps/public-web/src/lib/catalog/related-products.server.ts
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/_components/related-products.tsx
- apps/public-web/src/components/homepage-product-section.tsx (`ProductRow`)
- apps/public-web/app/api/missing-lists/[productId]/cards/route.ts
- apps/public-web/src/providers/CartProvider.tsx
- apps/public-web/src/lib/commerce/cart-actions.ts
- apps/public-web/src/lib/clients/medusa.ts
- apps/public-web/app/api/cart/add/route.ts
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/_components/product-gallery.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/[handle]/_components/purchase-panel.tsx
- apps/backend/src/admin/widgets/product-avif.tsx
- apps/backend/src/admin/widgets/product-preview.tsx
- apps/backend/src/lib/product-preview-token.ts
- apps/backend/src/api/admin/products/[id]/preview-link/route.ts
- apps/backend/src/api/store/product-preview/route.ts
- apps/public-web/src/lib/catalog/product-preview.server.ts
- apps/public-web/src/components/missing-list/selection-tray.tsx
- apps/backend/src/api/admin/products/[id]/avif/route.ts
- apps/backend/src/workflows/upload-product-avif.ts
- apps/backend/src/modules/card-catalog/service.ts
- apps/backend/src/modules/collection-sale/service.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx

- apps/backend/src/subscribers/sync-strapi-product.ts
- apps/backend/src/integrations/strapi/product-sync.ts
- apps/cms/src/api/product/content-types/product/schema.json
- apps/cms/src/api/product-variant/content-types/product-variant/schema.json
- apps/public-web/src/lib/images.ts
- apps/public-web/next.config.ts
- apps/api/app/controllers/commerce_catalog_controller.ts
- apps/public-web/src/components/sections/recently-viewed.tsx

## After Implementation
- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
