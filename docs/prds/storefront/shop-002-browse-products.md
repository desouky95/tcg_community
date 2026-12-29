# SHOP-002: Browse products

## Outcome and scope

A shopper can discover Medusa collections and categories, browse products, compare available prices and narrow the results.

## Requirements

- Reuse a short-lived, region-and-scope-specific catalogue result set across filtered pages. Product and cart inventory checks remain live.

- Shop, category, and collection pages redirect signed-in shoppers with unverified email to /verify-email and preserve the requested page and filters.

- Display Medusa product types `Coming Soon` and `Pre-order` on shop, collection, and homepage cards. Keep Coming Soon products browsable; purchase eligibility is enforced by Medusa rather than CMS content.

- `/shop`, `/categories/[handle]` and `/collections/[handle]` share one listing layout: header, category chips (shop and category pages), Filter & Sort, removable chips, product grid and Load more. There are no discovery rows or compact view.
- `/shop` shows the enabled top-level Medusa categories as chips linking to their category pages. A category page shows its enabled direct children the same way; a category without children shows none. These chips, and the Category filter, follow the Medusa category ranking. Collection pages have no chips.
- A published Strapi Category Chips entry replaces the chips of its page: it picks the categories, their order and an optional name (the Medusa name is the fallback). Entries are optional. Disabled or deleted categories are skipped, and Medusa categories show when the entry has no usable chip or Strapi is down; a failed Strapi read is logged on the storefront server.
- Chips scroll sideways on one line on phones and wrap from the `sm` breakpoint. `/shop` shows either the chips or the Category filter, never both: the filter replaces the chips during a search or when the URL already selects a category, because a chip opens a category page without the search. The filter also replaces the chips while the URL has any attribute filter picked in `hideForFilters` on the shop's Category Chips entry, such as `release:Pre-order` or `deal:Sale`; the chips return when no picked filter is active.
- A category page lists products of the category and all its descendants, without duplicates, and offers a collection filter. A collection page offers a category filter. `/shop` offers a collection filter, plus the category filter whenever the chips are not shown.
- Filter groups: Category, Collection, one group per product attribute with lookup values (ordered by attribute rank; only values held by products in the page's full result set, by product count), Price and Availability. Category, collection and attribute values are multi-select; subcategories are indented and a parent includes its children. Groups collapse, and a group with more than eight values shows the rest behind Show more and adds a search box above its values. Search narrows the list in place, ignoring case and accents, shows a no-match message, never submits on Enter, and keeps selections hidden by the search applied.
- Listing filters, sort, chips, paging and empty states use `@tcg/ui-web`: Accordion groups (all open by default; collapsed groups stay mounted so their selections submit), Checkbox values with CountPill counts, RadioGroup availability, Select sort, Field and Input price, SearchBox group search, Button, IconButton and TextLink actions, and EmptyStatePanel. "All products" availability submits as `all`, which the URL parser drops.
- Desktop (`lg` and up) shows a sticky filters sidebar beside a three-column grid, with Sort by in the results toolbar. Sort by names the active sort as soon as the page renders, before the menu is opened. Each checkbox or radio change applies at once and keeps focus; price applies on its button. Controls reflect the choice immediately while the previous results stay visible, dimmed, until the new ones load. Below `lg`, one Filter & Sort drawer holds Sort and every group; choices apply on Apply. Long drawer lists scroll while Apply and Clear all stay pinned.
- Filter options cover the page's full result set (every product Load more would reveal), not just loaded cards. Attribute values show product counts for the current search, page scope and other selections; a selected group is counted without its own selection so sibling values stay visible. Values, categories and collections with no products in that set are hidden; selected ones stay so they can be cleared, and a category stays when any subcategory has products. Categories match by ID, so categories that share a name (such as Sealed Boxes under Football Cards and under Football Stickers) stay separate, and an empty category page offers no collection or attribute filters. Collections match by title; titles must stay unique. Price and availability selections do not narrow the options, since the search index has no price or stock. All counts load in one `/store/search` batch. If facets cannot load, attribute groups are hidden, category and collection options are shown unfiltered, and products still list.
- Selections are repeated URL parameters, such as `/shop?category=cards&category=stickers&collection=world-cup&attr=team:Liverpool`. Attributes use the index format `<handle>:<value>`; unknown attribute values match nothing and keep a removable chip. Choices within a group widen results; different groups narrow them. Active filters are grouped by filter: the filter name shows once, followed by a removable chip per value, in the order Search, Category, Collection, attributes, Price, Availability. Removing a chip updates the chips and sidebar at once, keeps the scroll position, and moves focus to the next chip, or to the product count when none is left; removing several quickly removes them all. Changes return to page 1. Clear all, in the chip row, sidebar and drawer, removes every filter and keeps the page, search and sort. The search has its own chip.
- Unknown or disabled values in the URL are ignored. Disabled categories hide their subcategories. If filter options cannot load, `/shop` hides those groups and still lists products.
- Category and collection pages show a navy banner when a published Strapi Listing Banner has an image for the record; the image is shown whole. Otherwise, or when the image is broken or Strapi is down, they show the plain title and description. Names and descriptions come from Medusa. Parent banners are not inherited.
- Listing copy is English only.
- Collection pages emit Open Graph and Twitter metadata (title, description, canonical URL and one absolute image) so links shared on Facebook, X and WhatsApp show a preview. The image is the collection's Medusa `metadata.image`, set in the Collection image widget on the Medusa Admin collection page (JPG, PNG or WebP up to 10 MB, uploaded through Medusa's file storage; Remove clears the key). Without it, the published Strapi Listing Banner image is used.
- Category pages emit the same metadata as collection pages: own title, description, canonical URL without filter parameters, and the CMS listing banner as the image. Product cards link to `/shop/<handle>`, the canonical product URL.

- Products carry filter attributes from the `productAttribute` Medusa module: Manufacturer, Competition, Season, Format, Player, Team and Condition, seeded by a migration script. A second migration script adds the navigation attributes Franchise, Card Characteristics (`trait`), Release and Deal, and seeds the fixed values that storefront navigation links use (`attr=<handle>:<value>`) for Manufacturer, Competition and the new attributes. A product can hold several values per attribute; values are shared across products and matched case-insensitively. Admins set them in the product page Attributes widget, typing a new value or picking an existing one, or in the create-product form's Organize step. Category, collection and product type stay native Medusa fields. A third migration script creates the navigation category tree (Football Cards, Football Stickers, Entertainment and Missing Lists, each with its listed subcategories) by handle. Existing categories keep their name and rank; a listed subcategory that sits at the top level is moved under its parent. A fourth migration script creates the navigation collections (Match Attax, Premier League Flagship, Chrome, Merlin, Adrenalyn XL, Prizm, World Cup Stickers, Premier League Stickers) by handle, leaving existing ones untouched.
- The Medusa Admin create-product form (patched through `patches/@medusajs__dashboard@2.22.1.patch`) lets admins create a product type, collection, tag or category from its Organize step: typing a name with no match offers `Create "<name>"`, which creates it and selects it. A category is created active and public, under the category being browsed in the picker when the admin typed (top level otherwise). The same step has an Attributes section and an Opening stock section (quantity and stock location, first location by default). Both are sent as `additional_data` on `POST /admin/products`; the `productsCreated` hook sets the attribute values and creates a stock level at that location for each variant that manages inventory and has no level there yet. Invalid extras reject the request, and a hook failure rolls the new product back.
- Attribute values are lookup data managed in Medusa Admin. The Product attributes page shows one card per attribute with its value count; a card opens that attribute's view, which has an add-value input, a CSV import with a downloadable sample, and a searchable table of values with rename and delete. The CSV has one column with header `value`; the attribute is the one being viewed. Imports validate every row before sending, skip values that already exist in any casing, and report created and skipped counts. Renaming to an existing value is rejected. Deleting a value removes it from every product after confirmation. Renames and deletes re-index the affected products through the `product-attributes.updated` event without triggering product subscribers.
- The `product` search index exposes `category` (names), `category_ids`, `collection`, `product_type` and `attributes` (`"<handle>:<value>"`, e.g. `team:Liverpool`) as filterable facets; `attributes` is also searchable. Saving attributes re-indexes the product. The storefront filters use `attributes`, `category_ids` and `collection`; related products use the `category` names. A change to the index fields needs `db:migrate` and then a Medusa start, which fills the new index version and switches to it.
- The `release` attribute in the index comes only from the product type: `Pre-order` gives `release:Pre-order`, `Coming Soon` gives `release:Coming Soon`, and any other type gives none. Changing the type re-indexes the product, so it joins or leaves `/shop?attr=release:Pre-order` and `/shop?attr=release:Coming%20Soon` without other edits. Release values saved on products are ignored, and the Admin attribute forms do not show Release. After deploying this rule, re-index products once with `POST /admin/search-indexes/product/reindex`.
- `attr=deal:Sale` lists products with the Deal value `Sale` and every product with a variant that an active `sale` price list discounts (`original_amount` above `calculated_amount`). The filter sidebar counts both once. `Bundle` and `Clearance` match Deal values only. Sale products are read from live region prices, cached for 60 seconds, so draft, scheduled and expired price lists do not count and no re-index is needed. If prices cannot load, `Sale` falls back to the Deal value. Promotions do not count as offers here.
- Use the published Strapi Storefront Navigation entry for the navigation structure, order, links, and localized copy. The initial Next Pull menu uses New Releases, Shop, Collections, and Missing Lists. Desktop opens one mega menu at a time. The mobile drawer uses nested single-open accordions sharing one start edge; store sections lead at the largest size, the fixed Home and Collector Disk links follow as a quieter list, and Sign in plus the primary action stay pinned to the drawer foot while the list scrolls.
- Navigation menus are text-only on desktop and mobile. Desktop link groups use the full panel width.
- Sections can have an optional destination using the existing path, category, or collection link component. A resolved destination takes precedence over groups and promotions and renders the section label as a direct link on desktop and mobile. Without a valid destination, retain the existing dropdown and empty-section filtering.
- Below 768 px the header pins to the top, slides away while scrolling down past 120 px and returns on scroll up; it stays while the menu or search is open, and desktop keeps a header that scrolls away. The header publishes its visible height as `--header-h` (0 when hidden or scrolling away): page scroll padding adds it, so anchors, `scrollIntoView` and focused fields land below it, phones also reserve the tab bar at the bottom, and page-level sticky content (Collector Disk story chapters) offsets by it.
- The shared public shell fills at least the viewport height. Its main content grows between the header and footer on short pages; long pages scroll normally without overlapping the footer.
- Translate menu copy in English and Arabic. Mirror the navigation and drawer in RTL. Support keyboard activation, visible focus, outside dismissal, and Escape focus restoration on both screen sizes. Preserve the installed account and cart controls.
- Use a 24 px desktop header gutter, an 84 px logo and account row, and 44 px minimum heights for desktop navigation controls. Align the logo with the first navigation label.
- Place a compact product search field immediately before the cart in the desktop header's utility group. At narrower widths put it below the logo and utility controls. Localize the field and submit control in English and Arabic.
- Below 768 px the header row keeps only the logo, a search button, the theme toggle, cart and menu button. The search button grows the search row open below (height and fade over 300 ms, the brand row stays put) while the field sweeps out from the button's edge (clip reveal, 450 ms, mirrored in RTL) and the magnifier turns into a close mark; closing reverses faster and reduced motion skips it and focuses the field within the tap so phones raise the keyboard; the X, Escape (after any open results), a press outside the row or navigating closes it, and a fixed bottom tab bar (z-50, above page content, below dialogs) carries fixed storefront tabs: Home, Shop (`/shop`), Wishlist and Account (Sign in when signed out). The active tab gets a lime pill with a navy icon; wishlist shows an announced count badge. Tabs are 44 px+ tall, labelled in English and Arabic, mirrored in RTL, and sit above the safe-area inset. The tab bar is absent on `/checkout` and hidden while the missing-list selection dock shows; the shell pads its foot so the footer clears the bar, and the WhatsApp button and cookie notice lift above it. Below 768 px the WhatsApp button is hidden on product listings, where it would cover the add-to-cart buttons; the footer keeps the support contacts.
- While the shopper types, debounce requests to Medusa's product index and reveal an animated panel beneath the field. Show at most five product matches with titles and available thumbnails, plus a persistent View all results link. Each product opens its detail page. Keep the panel usable with the keyboard and respect reduced motion.
- Open `/shop?q=…` from View all results or form submission. Use the same product index for matches, default to relevance, and hydrate matching products from the Store API for current price, availability, and card data. Keep the query through filters and paging. Show a removable search term and recovery when there are no matches or search is unavailable.
- Open desktop navigation panels on mouse hover and keep click and keyboard activation. Resize one panel over 320 ms and fade in the selected section over 200 ms when switching. Respect reduced-motion preferences and give hovered subitems an inset outline.
- Underline desktop navigation triggers on hover and while their panels are open.
- Every desktop navigation panel is in the served HTML, with closed panels `hidden`, so search engines can follow category and collection links without opening a menu. Only the open panel is visible, measured and reachable by Tab.
- `/shop` declares itself canonical, so filter, sort and page variants point to it.
- Resolve curated category and collection IDs to their current public Medusa Store API handles in one batch per type. Omit unavailable records and empty groups. Editors control which collections and categories appear.
- Keep direct links to Home, Shop, and Collector Disk available while the published navigation document is missing or invalid. A `/shop` link is a plain link on desktop and mobile. Strapi continues to own existing storefront editorial content and missing-list artwork.
- Next.js resolves a collection by handle and reads its products, region-calculated prices and available inventory from Medusa; unpublished products are not shown.
- Product list and homepage queries name only the fields cards, sorts and filters read (`cardProductOptions` in `homepage-product-queries.ts`). Do not add a `+field`: it brings back Medusa's default fields, which add megabytes per listing because missing lists have hundreds of variants. A card that needs a new product field must add it to that list.
- Uploaded images in DigitalOcean Spaces (Medusa product images, Strapi hero, banner, listing-banner and pack images) are served through `next/image` (`resizedImage` in `src/lib/images.ts`) as resized AVIF or WebP copies with `srcSet`; other hosts keep the original URL. Product and missing-list cards request the size of a card (half the screen on phones, a quarter from `lg`). The first listing card, the first hero slide and the listing banner load with high priority; the rest of the grid, carousels, the homepage banner strip and missing-list pack covers load lazily. The banner strip reserves its height from the Strapi image size.
- Storefront code imports `@tcg/ui-web` components by path, not from the package root, so pages download only the components they use. The header search loads the Medusa client on the first search, and product grids load the pack-opening animation only when a pack card is shown.
- Collection pages use a shared product card with prominent artwork, playful brand-color geometry, price and available stock status.
- Product cards on listings, homepage sections and editorial rails show the lowest variant price; when variant prices differ the label reads `From <price>` (`productCardPrice` in `apps/public-web/src/lib/catalog/homepage-product-queries.ts`).
- Sale display: when a Medusa sale price list lowers the shown price (`original_amount` above `calculated_amount`), the old price is struck through before the new one. Each amount is an unbreakable unit, so on narrow mobile cards the new price wraps whole onto its own line below the old one. A live automatic or explicitly advertised promotion targeting a variant by `items.variant_id` (CAT-018), or a product category by `items.product.categories.id` (every variant of products directly in that category; subcategories are not included, matching Medusa), displays a blue offer label above the price. The response excludes the promo code. Labels come from `GET /store/promotion-badges`, cached for minutes, and are empty when it fails. Cards render it through `productCardPriceView`.
- Standard homepage product cards use a four-line title area at phone widths. Longer titles scroll within that area. At wider widths the title wraps freely.
- Pack cards are switched off for now (`PACK_CARDS = false` in `apps/public-web/src/components/shop-product-card.tsx`): missing-list products use the regular product card (CMS thumbnail when set, no pack opening, no "Missing list" badge, no quick add). The pack-card requirements below apply when it is switched back on.
- Missing-list product cards reuse the normal product card background geometry and surface treatment. Pack and revealed sticker images stay contained without cropping or zooming; revealed stickers have no backing color. Pack gradient and shimmer effects are prop-controlled and disabled for these cards; the open button appears on desktop hover or keyboard focus.
- Storefront classifies missing-list products from Medusa product `metadata.type === "missing_list"`; CMS media does not determine product type. CMS provides optional pack thumbnails and sticker images; with no CMS sticker media (or no CMS record), the product's own Medusa images (excluding the thumbnail) act as stickers, and the Medusa thumbnail as the pack. Cards with both images offer one floating pack-opening button that starts `PackOpening2D` inline; cards missing either image show no opening button. Product title links to normal product details. No modal; keyboard and reduced-motion support remain.
- Listing cards (`/shop`, category and collection pages), homepage collection sections and editorial product rails float two controls over the artwork: a wishlist heart at the bottom start and, for purchasable products, a navy add-to-cart button at the bottom end. They reveal on desktop hover or keyboard focus and stay visible on touch layouts, and while the item is saved or in the cart. Both are siblings of the card link, never nested inside it.
- Add to cart appears only for single-variant, priced products with stock or backorder allowed; never for missing lists or Coming Soon. It adds one unit without opening the cart drawer, then morphs into a `− quantity +` stepper bound to the cart line. Plus stops at the stock cap (max 99); at quantity 1 minus becomes remove, collapsing back to the add button. Errors show as toasts. Motion respects reduced-motion preferences.
- On narrow cards the heart steps above an open stepper so the two never overlap.
- While a missing-list pack is open, its card hides the "Missing list" badge and the wishlist heart so the revealed stickers stay visible; both return when the pack closes. Product-card packs draw no crimped-edge bars. On narrow cards the pack button reads "Open"/"Close" (accessible name stays "Open pack"/"Close pack") so the heart keeps its bottom-start position on every card.
- Homepage collection cards keep their own paper card style; missing-list cards on homepage sections use the shared missing-list card with sold-out status, wrapped in the same paper surface as the normal cards beside them. Each homepage collection section shows its products in one `ProductCarousel` row (`@tcg/ui-web`, Embla): 2 cards visible on phones, 4 from lg, equal-height cards; when the section limit holds more products than fit, it drags and shows previous/next buttons, otherwise no buttons; the controls sit inset to the card padding over the artwork. Homepage and rail queries request `+variants.inventory_quantity` so add-to-cart knows the stock cap.
- `/shop`, category and collection listings sort by season, new to old, by default (search results keep relevance). Sort by also offers Season, old to new. The season is the first four-digit year of the product's Season attribute (`2026/27`, `2010/2011` and `2009` all work); the latest one counts when a product has several. Products in the same season, and products without a season, are ordered newest first; those without a season always come last. If the search index is unavailable, the season sort falls back to newest first.
- Every listing, in every sort and in search, shows available products first. Coming Soon, Pre-order and sold-out products follow as one group at the end. The chosen sort applies inside each group, and products with unknown stock count as available.
- All listings show the active sort and removable URL-backed filters, validate price ranges, and grow with Load more: `?page=N` shows every product through page N (24 per page), so links, refresh and Back restore the whole grid. The button is a real link to the next page (works without JavaScript and for crawlers), appends without scrolling or dimming the grid, shows "Showing X of Y products" with a progress bar, announces the new count, moves focus to the first new product, and is replaced by "You've seen all N products" on the last page. Filter and sort changes return to page 1.
- Missing region pricing is explained with a retry.
- Every listing loads its complete matching set from Medusa, then the storefront filters, orders and pages it, so counts stay accurate and available products come first. The loaded set is cached once per scope and filters, whatever the sort.
- Every product keeps its price, and so its promotion label, when one request covers more than 4,000 variants. Medusa prices variants in batches of 4,000; `patches/@medusajs__pricing@2.22.1.patch` stops the first batch from disabling price calculation for later ones. Recheck the patch on each Medusa upgrade.
- `/shop`, category and collection pages show the shared `Breadcrumbs` (`@tcg/ui-web`) above the header: Home › Shop › each enabled ancestor category › the current category (collections: Home › Shop › collection). Ancestors are links with 44px tap height; the current page is last, unlinked, with `aria-current="page"`. Below `sm` the middle collapses to "…" (still read by screen readers, and a hidden crumb reappears while it has keyboard focus), keeping Home, the parent and the current page on one line with long names truncated. Product cards on category and collection pages link with `?category=<handle>` or `?collection=<handle>` so the product breadcrumb shows that listing. Each page also renders a schema.org `BreadcrumbList` JSON-LD with absolute URLs from `NEXT_PUBLIC_STOREFRONT_URL`.
- Listings with no products, including empty search and filter results, are `noindex, follow`. A failed product load is not marked.
- Listing product cards link to the clean `/shop/<handle>`. An in-app click adds `?category=<handle>` or `?collection=<handle>` so the product breadcrumb follows the listing; crawlers and new tabs get the clean URL.
- `proxy.ts` answers unknown or disabled category and collection handles with HTTP 404 and `app/not-found.tsx`. When Medusa is unreachable the request continues to the page.
- Unknown or disabled categories and collections return 404; empty listings, no matching results and service failures have distinct states.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.

- The storefront region uses the hours cache profile. Filter options, listing banners, shop, category and collection listings without search, price or stock filters, and the navigation data use 60-second server revalidation. Strapi publication events invalidate the menu and banner caches. Searches and price and stock filters refresh after 5 seconds. Navigation and card media fall back if upstream reads fail.
- The storefront offers light and dark themes. The first visit follows the OS setting; the header toggle saves the choice in `localStorage` (`theme`), and an inline script applies the `.dark` class before first paint. Toggling reveals the new theme in a circle growing from the button over 500 ms (View Transitions); reduced motion or browsers without the API switch instantly. Storefront UI uses theme-aware tokens (`brand-ink`, `brand-ink-muted`, `card`, `background`, `surface-sunken`, `surface-well`); text on lime fills stays navy (`primary-700`) in both themes. Text meets 4.5:1 in both themes: in dark, danger/success text (`danger-600`, `success-600`) and blue text (`accent-600`) lift to light shades, solid blue buttons with white text use `secondary-600`, and the collector-disk story sections follow the theme.

## Acceptance and verification

- Toggle the theme and verify the circular reveal starts at the button and covers the viewport, then repeat with reduced motion on and verify an instant switch.
- With the OS in dark mode and no saved choice, verify the storefront loads dark with no light flash. Toggle the header theme button, reload, and verify the choice persists and the button's accessible name names the other theme.

- In the served HTML of `/shop`, verify every menu category link is present before any menu opens. On desktop, open each section and verify only its links show, Tab from the trigger focuses its first link, and Shift+Tab returns to the trigger.
- Verify a category page has its own title, description and a canonical URL without filter parameters.
- Loading states for the shop page and its route loading state use the shared `BrandLoader` (animated Next Pull logo, `role="status"`, static under reduced motion) instead of plain text. Verified by typecheck; not checked in a browser because local API hosts did not resolve.
- On a phone, scroll a long listing down and up and verify the header hides and returns, stays while search or the menu is open, a hash link or `scrollIntoView` target is not covered by the header or tab bar, and Collector Disk chapters sit below a visible header. On desktop verify the header still scrolls away.
- At 375 px and 320 px, verify the logo, search, theme, cart and menu header row, the search row opening focused and closing with X, Escape and navigation, all four tabs, the wishlist badge, the active pill on Home, Shop listings, Wishlist and Account, Arabic RTL order, dark theme, the footer clear of the bar, the WhatsApp button and cookie notice above it (no WhatsApp button on product listings), no bar on `/checkout`, and no bar from 768 px up.
- Type a known product term in the shared header. Verify at most five results, direct product links, and View all results opening the encoded query on Shop. Check Enter and magnifier submission, Escape and outside dismissal, desktop and phone layout, Arabic RTL, reduced motion, and loading, empty, and error states. Verify the query persists through filters and pagination on Shop and can be cleared.

- Manually publish a section with a path destination and no groups, confirm it stays in section order and navigates on desktop and mobile, and confirm mobile navigation closes. Check category and collection destinations, invalid destinations, mixed dropdown/link sections, keyboard focus, and existing English/Arabic labels. Check short and long shared-layout pages at desktop and mobile widths for footer placement.
- On `/shop`, a top-level category, a nested category (e.g. `/categories/missing-lists-football-stickers`) and a collection, verify the breadcrumb trail, each ancestor link, `aria-current="page"` on the last item, the collapsed "…" trail at phone width, RTL chevrons, and that the `BreadcrumbList` JSON-LD passes the Rich Results Test. Verified by typecheck only; local API hosts did not resolve.
- Verify an empty category and a filter with no matches have a `noindex` robots meta tag, and a populated listing has none.
- Verify listing cards have no query in their `href`, and that clicking one from a collection page keeps that collection in the product breadcrumb.
- Open an unknown and a disabled category and collection handle and verify 404. Check an empty and a populated category, and a Medusa outage.
- Upload a collection image in Medusa Admin, verify the `/collections/[handle]` HTML has `og:image` with that absolute URL and the Facebook Sharing Debugger shows it after a re-scrape. Remove it and verify the Listing Banner image is used, or no image when there is no banner.
- On `/shop`, select two categories and one collection, verify results, chips, Load more (count, progress, focus on the first new product, last-page message), Back to a loaded `?page=3` restoring all cards, Forward and chip removal.
- Open `/shop` with a product whose variants have different prices; verify its card reads `From` plus the lowest price, and a single-price product shows the price alone.
- Open a listing whose products total more than 4,000 variants, such as `/categories/missing-lists`; verify every card shows a price.
- Add a sale price list and a live automatic promotion on one variant; after the listing cache refreshes, verify the card shows the label and the struck-through old price. Verified locally in the browser on `/shop`.
- Target an advertised promotion at a category through the built-in Medusa rule; verify every product directly in that category shows the label, and a product only in a subcategory does not.
- On `/shop`, a category page, a collection page and a search, verify Coming Soon, Pre-order and sold-out products appear only after every available product, in each sort and across Load more.
- On `/shop`, a category page and a collection page, verify the default sort is Season, new to old with no `sort` in the URL. Switch to Season, old to new and verify the order reverses while products without a season stay last. Verify `?sort=newest` still sorts by date.
- At desktop width on `/shop`, a category page and a collection page, select two values of one attribute and one of another; verify results widen within an attribute and narrow across attributes, counts update, focus stays on the checkbox, Sort by and Apply price work, and chips remove single values. Repeat in the phone drawer with Apply. In a group with more than eight values, search with different casing and accents, check the no-match message, tick a match, clear the search and verify the tick remains. Verify Clear all on a category page stays on that page.
- Open `/shop?attr=deal:Sale&attr=manufacturer:Topps&attr=deal:Bundle&attr=deal:Clearance&sort=title` at desktop and phone width; verify `Deal` shows once with three chips and `Manufacturer` once with one. Remove two chips quickly and verify neither returns. With the keyboard, verify focus moves to the next chip, then to the product count after the last one. With a search and a sort active, verify each Clear all (chip row, sidebar, drawer) keeps both.
- At desktop width, open a category or collection with few products and scroll to the end; verify the page ends at the footer with no blank space below it, and the filters sidebar still scrolls on its own.
- On `/shop`, verify chips show without a Category filter; with `?q=` or `?category=`, verify the Category filter shows without chips and keeps the search.
- Pick `release: Pre-order` in `hideForFilters` on the shop's Category Chips entry and publish. Verify `/shop?attr=release:Pre-order` shows the Category filter without chips, `/shop` and `/shop?attr=deal:Sale` keep the chips, and removing the filter brings them back.
- Without Category Chips entries, verify `/shop` shows top-level categories, a parent category shows its children, and a leaf category shows no chips. Publish entries for the shop and one category and verify selection, order, custom names and the Medusa name fallback; unpublish them and verify the Medusa categories return.
- Publish, unpublish and omit a Listing Banner and verify the banner and plain header on desktop and mobile, including a broken image.
- In DevTools Network on `/shop`, the homepage and a product page, verify product, hero and banner images load from `/_next/image` as AVIF or WebP at about their shown width, only the first screen's images load before scrolling (missing-list pack covers included), and the first listing image, hero and listing banner have high priority.
- Check all published sections in both languages on desktop and mobile. Verify group-wide links, promo links, keyboard tab order, Escape focus restoration, navigation dismissal, touch interaction, and RTL drawer placement.
- Hover between desktop sections with different content heights, then move into the panel. Verify that it stays open, resizes to the active section, and reveals the new content. Repeat with reduced motion and verify immediate transitions.
- Verify representative category and collection destinations against published Medusa records. Change a Medusa handle and verify the link updates after cache revalidation. Reorder draft items, confirm the published order persists, then publish and verify the storefront updates.
- Check a long homepage product title at phone and desktop widths. Verify the full title can be read by scrolling on phones without growing the card, and is visible in full at desktop widths.
- After `db:migrate`, open a product in Medusa Admin, set Team and Player values, save, reload and verify they persist; reuse an existing value with different casing and verify no duplicate is created. Verify `/categories/football-cards` lists its subcategories' products. Re-index products and verify `POST /store/search` filters on `attributes`, `category_ids`, `collection` and `product_type`.
- With two categories sharing a name, one with products and one empty, verify the listing filters offer only the one with products (the empty one stays only while selected), and the empty category page offers no collection or attribute filters. With both holding products, verify each page offers only its own products' filters.
- Set a product's type to `Pre-order` and verify it appears on `/shop?attr=release:Pre-order`. Change it to `Coming Soon` and verify it moves to that listing. Clear the type and verify it leaves both. Verify Release is missing from the product Attributes widget and the create form, and still listed in the Strapi filter picker.
- Open `/shop?attr=deal:Sale&attr=deal:Bundle&attr=deal:Clearance` and verify it lists discounted price-list products and products with any of those Deal values, each once. Verify the Sale count in the sidebar matches `/shop?attr=deal:Sale`. End the price list and verify its products leave after the cache refreshes.
- On `/shop`, a category page and a collection page with more products than one page, verify attribute values, categories and collections only list options held by products in the whole result (load more and confirm none are missing), a selected value stays listed, and a parent category stays when only a subcategory has products.
- In Medusa Admin, open Create product. In Organize, type a new type, collection and tag and choose `Create`; verify each is selected and still selected after switching tabs. Browse into a category, type a new name, create it and verify it is selected and nested under that category. Set two attribute values (one new) and an opening stock of 5 at a location, publish, and verify the product page shows the attributes and 5 stocked at that location for each variant. Enter `-1` as stock and verify the form shows an error and sends no stock.
- On the Product attributes admin page, verify a card per attribute with its value count, and open one. Add a value, add it again in different casing and verify it is skipped. Download the sample CSV, import it, then import a file with new, duplicate and malformed rows; verify the malformed row blocks the import, then fix it and verify created and skipped counts and the updated card count. Rename a value used by a product and verify the product widget and search index show the new name; delete it and verify it leaves the product and index.
- Manually verify both labels across shop, collection, and homepage sections, including missing-list products and products without a special type.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- With pack cards off, verify missing-list products on `/shop`, the homepage and editorial rails show the regular card with no Open pack button.
- Missing-list pack previews open inline; their open button is visible on touch screens and revealed on desktop hover or keyboard focus.
- In Dev Compose, verify that Strapi pack thumbnails and stickers with relative URLs load through the browser-facing Strapi origin.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.

## UI Page Used

- `/collections/[handle]` — dynamic storefront collection listing.
- `/shop` — general product listing with category, collection and product attribute filters; desktop filters sidebar.
- `/categories/[handle]` — dynamic category listing.
- Homepage collection product cards.

## Backend API Route Used

- Strapi `GET /api/storefront-navigation` returns the published navigation document.
- Strapi `GET /api/listing-banners` returns the published banner for a category or collection. Grant the storefront API token permission to find Listing Banner.
- Strapi `GET /api/category-chip-rows` returns the published chips for the shop page or a category page. Grant the storefront API token permission to find Category Chips.
- `GET /api/v1/auth/me` supplies the signed-in shopper’s email verification status.

- `GET /api/commerce/customer` initializes checkout CSRF through the storefront before the background customer-link POST.

- Native Medusa Admin `POST /admin/uploads` and `POST /admin/collections/:id` — the Collection image widget uploads the file and saves its URL to `metadata.image`.
- Medusa Store API: `GET /store/collections`, `GET /store/product-categories` and `GET /store/products`, plus `GET /store/regions` for country-to-region resolution.
- Medusa Store API: `GET /store/products` includes product metadata for card classification.
- Medusa Store API: `POST /store/search` on the `product` index supplies the suggestions and Shop matches. `GET /store/products` hydrates matching IDs for Shop cards and native filters.
- Medusa Admin API: `POST /admin/products` accepts `additional_data.attributes` (`{ attribute_id, value }[]`) and `additional_data.stock` (`{ location_id, quantity }`); `POST /admin/product-types`, `/admin/collections`, `/admin/product-tags` and `/admin/product-categories` create organize options inline.
- Medusa Admin API: `GET /admin/product-attributes` lists attributes and their values; `GET` and `POST /admin/products/:id/attributes` read and replace a product's attribute values; `GET /admin/product-attributes/:id` returns one attribute and its values; `POST /admin/product-attributes/values` adds lookup values (manual or CSV); `POST` and `DELETE /admin/product-attribute-values/:id` rename and delete one.
- Medusa Store API: `POST /store/search` on the `product` index filters and facets on `category_ids`, `collection`, `product_type` and `attributes`. Listings send a `queries` batch for attribute, category and collection facets and filter attribute selections with `$overlaps`. The season sort reads each product's season from `attributes`.
- Medusa Store API: `GET /store/product-attributes` returns attribute handles, labels and rank for filter groups; `?values=true` adds each attribute's lookup values for the CMS navigation filter picker.
- `GET /store/promotion-badges` — variant ID → `{ label, registeredOnly, endsAt }` for live automatic and explicitly advertised promotions targeting chosen variants or product categories.
- Strapi Content API: `GET /api/products` provides pack thumbnails and sticker images for the Medusa product IDs.
- `POST /api/commerce/customer` checks the Adonis session and links the signed-in shopper's account in the background using the browser's CSRF header.

## Related Files
- packages/ui-web/src/components/primitives/brand-logo/index.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/loading.tsx

- apps/public-web/src/components/product-card-actions.tsx
- apps/public-web/src/components/sale-price.tsx
- apps/public-web/src/components/product-card-price.tsx
- apps/public-web/src/lib/catalog/promotion-badges.server.ts
- apps/backend/src/api/store/promotion-badges/route.ts
- apps/backend/src/lib/promotion-badges.ts
- packages/ui-web/src/components/patterns/product-card/index.tsx
- apps/public-web/src/components/missing-list-product-card.tsx
- apps/public-web/src/components/shop-product-card.tsx
- apps/public-web/src/lib/catalog/collection-queries.ts
- apps/public-web/src/providers/CartProvider.tsx

- `apps/public-web/proxy.ts` applies the storefront verification redirect and the 404 for unknown listings.
- apps/public-web/app/not-found.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/listing-product-link.tsx
- apps/public-web/src/lib/catalog/product-handle.server.ts
- apps/public-web/src/components/homepage-product-section.tsx
- apps/public-web/src/components/editorial/product-rail.tsx

- apps/public-web/app/(shared-layout)/(store)/shop/page.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/commerce-customer-link.tsx
- apps/public-web/app/(shared-layout)/(store)/categories/[handle]/page.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/product-listing.tsx
- packages/ui-web/src/components/next/public-header/index.tsx
- packages/ui-web/src/components/next/mobile-tab-bar/index.tsx
- apps/public-web/src/components/storefront-tabs.tsx
- packages/ui-web/src/components/patterns/theme-toggle/index.tsx
- packages/ui-web/src/foundations.css
- apps/public-web/src/components/wishlist.tsx
- apps/public-web/src/components/cookie-notice.tsx
- apps/public-web/src/components/storefront-search.tsx
- apps/public-web/src/components/storefront-search-results.tsx
- apps/public-web/src/lib/catalog/product-search.ts
- packages/ui-web/src/components/next/public-shell/index.tsx
- packages/ui-web/src/components/next/storefront-navigation/index.tsx
- packages/ui-web/src/components/next/frozen-route/frozen-route.tsx
- packages/ui-web/src/components/next/page-animate-presence/index.tsx
- packages/ui-web/src/storefront-navigation.test.tsx
- apps/public-web/src/lib/catalog/storefront-navigation.server.ts
- apps/cms/src/api/storefront-navigation/content-types/storefront-navigation/schema.json
- apps/cms/scripts/import-storefront-navigation.mjs
- apps/public-web/src/lib/clients/medusa.ts
- apps/public-web/tests/shop-navigation.test.mjs
- apps/public-web/src/lib/catalog/shop-data.server.ts
- apps/public-web/tests/shop-data.test.mjs
- apps/public-web/app/(shared-layout)/(store)/collections/[handle]/page.tsx
- apps/backend/src/admin/widgets/collection-image.tsx
- apps/public-web/src/lib/catalog/shop-data.server.ts
- apps/public-web/app/(shared-layout)/(store)/_components/active-filters.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/filter-drawer.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/filter-fields.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/listing-filters.tsx
- apps/backend/src/api/store/product-attributes/route.ts
- apps/public-web/app/(shared-layout)/(store)/_components/listing-products.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/listing-header.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/scoped-listing.tsx
- packages/ui-web/src/components/patterns/breadcrumbs/index.tsx
- apps/public-web/src/lib/catalog/listing-banner.server.ts
- apps/cms/src/api/listing-banner/
- packages/ui-web/src/components/patterns/link-chips/index.tsx
- apps/public-web/src/lib/catalog/category-chips.server.ts
- apps/cms/src/api/category-chip-row/
- apps/cms/src/components/navigation/category-chip.json
- packages/ui-web/src/components/patterns/product-card/index.tsx
- apps/public-web/src/components/missing-list-product-card.tsx
- apps/public-web/src/components/shop-product-card.tsx
- apps/public-web/src/lib/catalog/product-card-visuals.server.ts
- packages/ui-web/src/components/interactive/pack-opening/pack-opening-2d.tsx
- packages/ui-web/src/components/patterns/product-carousel/index.tsx
- apps/public-web/src/lib/catalog/collection-queries.ts
- apps/public-web/src/lib/catalog/homepage-product-queries.ts
- apps/public-web/tests/collection-queries.test.mjs
- apps/backend/src/modules/card-catalog/service.ts
- apps/backend/src/modules/collection-sale/service.ts
- apps/backend/src/modules/product-attribute/
- apps/backend/src/links/product-attribute-value.ts
- apps/backend/src/migration-scripts/seed-product-attributes.ts
- apps/backend/src/migration-scripts/seed-navigation-attributes.ts
- apps/backend/src/migration-scripts/seed-navigation-categories.ts
- apps/backend/src/migration-scripts/seed-navigation-collections.ts
- apps/backend/src/workflows/set-product-attributes.ts
- apps/backend/src/api/admin/products/[id]/attributes/
- apps/backend/src/api/middlewares.ts
- apps/backend/src/admin/widgets/product-attributes.tsx
- apps/backend/src/admin/lib/attribute-field.tsx
- apps/backend/src/admin/lib/product-create-extras.tsx
- apps/backend/src/api/admin/products/validators.ts
- apps/backend/src/workflows/hooks/product-created.ts
- patches/@medusajs__dashboard@2.22.1.patch
- patches/@medusajs__pricing@2.22.1.patch
- apps/backend/src/admin/routes/product-attributes/page.tsx
- apps/backend/src/admin/routes/product-attributes/[id]/page.tsx
- apps/backend/src/admin/routes/missing-list/components/csv.ts
- apps/backend/src/workflows/product-attribute-values.ts
- apps/backend/src/api/admin/product-attributes/
- apps/backend/src/api/admin/product-attribute-values/[id]/route.ts
- apps/backend/src/search/product.ts
- apps/backend/src/search/helpers/attribute-values.ts
- apps/backend/src/search/helpers/resolve-product-ids.ts
- apps/backend/medusa-config.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx
- apps/public-web/src/lib/images.ts
- apps/public-web/next.config.ts
- packages/ui-web/src/components/patterns/hero-slider/index.tsx
- apps/public-web/src/lib/cms/homepage.server.ts
- apps/public-web/app/(shared-layout)/page.tsx
- apps/public-web/app/layout.tsx
- apps/public-web/app/(shared-layout)/layout.tsx
- apps/public-web/src/components/footer-navigation.tsx
- packages/ui-web/src/components/patterns/theme-toggle/index.tsx
- packages/ui-web/src/tokens.css

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
