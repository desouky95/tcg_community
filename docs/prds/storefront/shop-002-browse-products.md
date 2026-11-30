# SHOP-002: Browse products

## Outcome and scope

A shopper can discover Medusa collections and categories, browse products, compare available prices and narrow the results.

## Requirements

- Shop, category, and collection pages redirect signed-in shoppers with unverified email to /verify-email and preserve the requested page and filters.

- Display Medusa product types `Coming Soon` and `Pre-order` on shop, collection, and homepage cards. Keep Coming Soon products browsable; purchase eligibility is enforced by Medusa rather than CMS content.

- `/shop`, `/categories/[handle]` and `/collections/[handle]` share one listing layout: header, Filter & Sort, removable chips, product grid and pagination. There are no discovery rows or compact view.
- A category page lists products of the category and all its descendants, without duplicates, and offers a collection filter. A collection page offers a category filter. `/shop` offers both.
- Filters are one drawer on all screen sizes: Sort, Category, Collection, Price, Availability. Category and collection are multi-select; subcategories are indented and a parent includes its children. Choices apply on Apply. Long lists scroll while Apply and Clear all stay pinned.
- Selections are repeated URL parameters, such as `/shop?category=cards&category=stickers&collection=world-cup`. Choices within a group widen results; different groups narrow them. Each selection has its own chip, changes return to page 1, and Clear all keeps the current page.
- Unknown or disabled values in the URL are ignored. Disabled categories hide their subcategories. If filter options cannot load, `/shop` hides those groups and still lists products.
- Category and collection pages show a navy banner when a published Strapi Listing Banner has an image for the record; the image is shown whole. Otherwise, or when the image is broken or Strapi is down, they show the plain title and description. Names and descriptions come from Medusa. Parent banners are not inherited.
- Listing copy is English only.
- Use the published Strapi Storefront Navigation entry for the navigation structure, order, links, and localized copy. The initial Next Pull menu uses New Releases, Shop, Collections, and Missing Lists. Desktop opens one mega menu at a time. The mobile drawer uses nested single-open accordions.
- Navigation links can include an optional Strapi image. On desktop, hovering or focusing a section link previews its image in the right-side feature panel; mobile remains text-only. Missing or failed images use the panel fallback.
- Sections can have an optional destination using the existing path, category, or collection link component. A resolved destination takes precedence over groups and promotions and renders the section label as a direct link on desktop and mobile. Without a valid destination, retain the existing dropdown and empty-section filtering.
- The shared public shell fills at least the viewport height. Its main content grows between the header and footer on short pages; long pages scroll normally without overlapping the footer.
- Translate menu copy in English and Arabic. Mirror the navigation and drawer in RTL. Support keyboard activation, visible focus, outside dismissal, and Escape focus restoration on both screen sizes. Preserve the installed account and cart controls.
- Use a 24 px desktop header gutter, an 84 px logo and account row, and 44 px minimum heights for desktop navigation controls. Align the logo with the first navigation label.
- Open desktop navigation panels on mouse hover and keep click and keyboard activation. Resize one panel over 320 ms and fade in the selected section over 200 ms when switching. Respect reduced-motion preferences and give hovered subitems an inset outline.
- Underline desktop navigation triggers on hover and while their panels are open.
- Resolve curated category and collection IDs to their current public Medusa Store API handles in one batch per type. Omit unavailable records and empty groups. Editors control which collections and categories appear.
- Keep direct links to Home, Shop, and Collector Disk available while the published navigation document is missing or invalid. A `/shop` link is a plain link on desktop and mobile. Strapi continues to own existing storefront editorial content and missing-list artwork.
- Next.js resolves a collection by handle and reads its products, region-calculated prices and available inventory from Medusa; unpublished products are not shown.
- Product list and homepage queries request `+variants.metadata` for Medusa Variant Images.
- Collection pages use a shared product card with prominent artwork, playful brand-color geometry, price and available stock status.
- Standard homepage product cards use a four-line title area at phone widths. Longer titles scroll within that area. At wider widths the title wraps freely.
- Missing-list product cards reuse the normal product card background geometry and surface treatment. Pack and revealed sticker images stay contained without cropping or zooming; revealed stickers have no backing color. Pack gradient and shimmer effects are prop-controlled and disabled for these cards; the open button appears on desktop hover or keyboard focus.
- Storefront classifies missing-list products from Medusa product `metadata.type === "missing_list"`; CMS media does not determine product type. CMS provides optional pack thumbnails and sticker images. Cards with both images offer one floating pack-opening button that starts `PackOpening2D` inline; cards missing either image show no opening button. Product title links to normal product details. No modal; keyboard and reduced-motion support remain.
- All listings show the active sort and removable URL-backed filters, validate price ranges, and paginate results.
- Missing region pricing is explained with a retry.
- Default ordering and pagination use the Store API; price and availability filtering and price ordering evaluate the complete matching set to preserve accurate counts.
- Unknown or disabled categories and collections return 404; empty listings, no matching results and service failures have distinct states.
- Authorize each action against its resource and actor; reject invalid or stale operations without partial effects.
- Show relevant progress, confirmation, empty and failure states, including a clear next action.
- Use the service ownership and security boundaries in the shared contracts.

- The storefront region uses the hours cache profile. Filter options, listing banners, the default newest first page of each shop, category, or collection listing and the navigation data use 60-second server revalidation. Strapi publication events invalidate the menu and banner caches. Price and stock filters remain request-time reads. Navigation and card media fall back if upstream reads fail.

## Acceptance and verification

- Manually publish a section with a path destination and no groups, confirm it stays in section order and navigates on desktop and mobile, and confirm mobile navigation closes. Check category and collection destinations, invalid destinations, mixed dropdown/link sections, keyboard focus, and existing English/Arabic labels. Check short and long shared-layout pages at desktop and mobile widths for footer placement.
- Open an unknown and a disabled category and collection handle and verify 404. Check an empty and a populated category, and a Medusa outage.
- On `/shop`, select two categories and one collection, verify results, chips, pagination, Back, Forward and chip removal. Verify Clear all on a category page stays on that page.
- Publish, unpublish and omit a Listing Banner and verify the banner and plain header on desktop and mobile, including a broken image.
- Check all published sections in both languages on desktop and mobile. Verify group-wide links, promo links, keyboard tab order, Escape focus restoration, navigation dismissal, touch interaction, and RTL drawer placement.
- Hover between desktop sections with different content heights, then move into the panel. Verify that it stays open, resizes to the active section, and reveals the new content. Repeat with reduced motion and verify immediate transitions.
- Verify representative category and collection destinations against published Medusa records. Change a Medusa handle and verify the link updates after cache revalidation. Reorder draft items, confirm the published order persists, then publish and verify the storefront updates.
- Check a long homepage product title at phone and desktop widths. Verify the full title can be read by scrolling on phones without growing the card, and is visible in full at desktop widths.
- Manually verify both labels across shop, collection, and homepage sections, including missing-list products and products without a special type.

- The outcome is achieved for an eligible actor and unauthorized actors cannot access or change the resource.
- Missing-list pack previews open inline; their open button is visible on touch screens and revealed on desktop hover or keyboard focus.
- In Dev Compose, verify that Strapi pack thumbnails and stickers with relative URLs load through the browser-facing Strapi origin.
- Verify the main flow, validation and failure handling, including retries and concurrent changes where applicable.
- Verify integration with the owning service and its persisted state.

## UI Page Used

- `/collections/[handle]` — dynamic storefront collection listing.
- `/shop` — general product listing with category and collection filters.
- `/categories/[handle]` — dynamic category listing.
- Homepage collection product cards.

## Backend API Route Used

- Strapi `GET /api/storefront-navigation` returns the published navigation document.
- Strapi `GET /api/listing-banners` returns the published banner for a category or collection. Grant the storefront API token permission to find Listing Banner.
- `GET /api/v1/auth/me` supplies the signed-in shopper’s email verification status.

- `GET /api/commerce/customer` initializes checkout CSRF through the storefront before the background customer-link POST.

- Medusa Store API: `GET /store/collections`, `GET /store/product-categories` and `GET /store/products`, plus `GET /store/regions` for country-to-region resolution.
- Medusa Store API: `GET /store/products` includes product metadata for card classification.
- Strapi Content API: `GET /api/products` provides pack thumbnails and sticker images for the Medusa product IDs.
- `POST /api/commerce/customer` checks the Adonis session and links the signed-in shopper's account in the background using the browser's CSRF header.

## Related Files
- apps/public-web/src/lib/catalog/product-browse.server.ts

- `apps/public-web/proxy.ts` applies the storefront verification redirect.
- apps/public-web/src/components/homepage-product-section.tsx

- apps/public-web/app/(shared-layout)/(store)/shop/page.tsx
- apps/public-web/app/(shared-layout)/(store)/shop/commerce-customer-link.tsx
- apps/public-web/app/(shared-layout)/(store)/categories/[handle]/page.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/product-listing.tsx
- packages/ui-web/src/components/next/public-header/index.tsx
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
- apps/public-web/app/(shared-layout)/(store)/_components/filter-drawer.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/listing-products.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/listing-header.tsx
- apps/public-web/app/(shared-layout)/(store)/_components/scoped-listing.tsx
- apps/public-web/src/lib/catalog/listing-banner.server.ts
- apps/cms/src/api/listing-banner/
- packages/ui-web/src/components/patterns/product-card/index.tsx
- apps/public-web/src/components/missing-list-product-card.tsx
- apps/public-web/src/components/shop-product-card.tsx
- apps/public-web/src/lib/catalog/product-card-visuals.server.ts
- packages/ui-web/src/components/interactive/pack-opening/pack-opening-2d.tsx
- apps/public-web/src/lib/catalog/collection-queries.ts
- apps/public-web/src/lib/catalog/homepage-product-queries.ts
- apps/public-web/tests/collection-queries.test.mjs
- apps/backend/src/modules/card-catalog/service.ts
- apps/backend/src/modules/collection-sale/service.ts
- apps/public-web/app/(shared-layout)/checklists/page.tsx

## After Implementation

- Update this PRD’s UI page, API route, and related-files entries to match the implementation.
