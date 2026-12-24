# 012 — Related products on the product page

| Field | Value |
|---|---|
| Status | phase 1 in review |
| Owner | Claude |
| Worktree | — |
| Branch | feat/collector-disk-card-images (uncommitted) |
| Complexity | simple (public-web only for phase 1) |
| Workflow | Atlas spec -> Forge -> Atlas review |
| Source | [Kollectx comparison](../audits/kollectx-comparison-2026-12-24.md), P3-11 |

## Objective

Under each product, show a row of other products the shopper is likely to want, so a visit to one product leads to a second item in the cart.

## Context

- The product page is `apps/public-web/app/(shared-layout)/(store)/shop/[handle]/page.tsx`, rendered on the server. Missing-list products render `MissingListCardSelector` instead of the gallery.
- The Medusa search index (`apps/backend/src/search/product.ts`) already holds, per product: `category[]` (names), `collection`, `product_type`, `attributes[]` (`"player:Salah"`, `"team:Liverpool"`, `"trait:Autograph"`), `labels[]` (tags), and the price fields.
  - `POST /store/search` is open to the storefront (`apps/backend/src/api/middlewares.ts`, `configureStoreSearch`).
  - The storefront wrapper is `searchProducts()` (`src/lib/catalog/product-search.ts`).
  - Filters use `$and` and `{ attributes: { $overlaps: [...] } }` (see `attributeFilter` in `collection-queries.ts`).
  - One request can carry several `queries` (see `listListingFacets` in `shop-data.server.ts`).
- Pieces to reuse: the `ProductCarousel` pattern in `@tcg/ui-web` (used in `src/components/homepage-product-section.tsx`), `ShopProductCard` with `productCardPriceView`, `getMissingListVisuals`, and the region lookup in `homepage-product-queries.ts`.
- No backend change is needed for phase 1.

## Requirements

Phase 1 (`apps/public-web` only):
- Add `getRelatedProducts(product)` to `src/lib/catalog/`. Send one `POST /store/search` request with several ranked queries, each `take: 12`, each excluding the current `id`, in stock where the index allows it:
  1. **Same player** (singles): `attributes $overlaps ["player:<each player>"]`.
  2. **Same collection or set**: `collection = <collection title>`.
  3. **Same team**: `attributes $overlaps ["team:<team>"]`.
  4. **Fallback**: the deepest category the product is in.
- Merge the results in rank order, drop duplicates, and keep the first 8. Then load prices and stock for those IDs through `sdk.store.product.list({ id, region_id, fields })`. The index holds no regional prices, so this is the same step the homepage sections take.
- Render a section titled "You may also like" with `ProductCarousel` and `ShopProductCard` under the main block of the page. Show it for missing-list products too, under the selector.
- Put the section inside `<Suspense>` with the `LoadingGrid` pattern, so it never delays the main product. On error, or when nothing is found, render nothing.
- Cache it like the other catalog reads, with the same revalidate and tags as `product-detail.server.ts`.
- Add Arabic and English strings in `packages/locale`.

## Window for a better option than Kollectx

Kollectx shows one row of same-type products. Next Pull can do better from data it already has:

1. **"Complete the set" (phase 2, small).** When a single or a pack belongs to a collection that has a missing-list product, show a call to action above the carousel: "Missing cards from <set>? Pick them from our missing list." The set match is on `metadata.type === "missing_list"` and the same `collection`. This sells missing lists, which Kollectx does not have.
2. **Open a box to chase this card (phase 2, small).** On a single, add sealed packs, boxes and tins of the same collection as a separate rank (`product_type` in Box/Pack/Tin). Collectors who cannot afford the single often buy packs.
3. **Frequently bought together (phase 3, needs data).** Count pairs of products ordered together in Medusa orders, with a nightly job into a small table (or the product metadata), and use it as rank 0 once enough orders exist. Skip this until order volume makes the pairs meaningful.
4. **Recently viewed (phase 3, client only).** Keep a `localStorage` list of the last 10 handles, and show it as a second row on the product page and the cart page. No backend is needed.

## Out of scope

- Recommendations by machine learning or a vector store.
- Personalization from a signed-in collector's Collector Disk wants. This is a good later idea, building on task 011 phase 3.

## Acceptance criteria

- A single with a player shows other products of that player first, then the same set, then the same team.
- The current product never appears in its own row.
- Out-of-stock products appear only when fewer than 4 in-stock products exist, and then they are marked sold out.
- The main product renders even when search is down (the section is hidden).
- Update the PRD `shop-003-view-product.md` with `POST /store/search` and the new files.

## Edge cases and risks

- Category and collection matching in the index is by name (see the `shortcut:` note in `shop-data.server.ts`). Two collections with the same name would mix. Accept this for now.
- Missing-list products have empty `option_values`, but their `collection` is set, so rank 2 still works.
- Draft preview (`"preview" in result`): skip the section, since search scopes to published products.

## Decisions

- Medusa v2 plugins checked (2026-12-24) and rejected:
  - `@rsc-labs/medusa-products-bought-together-v2` 0.0.3, peers ^2.6.1
  - `product-relations-plugin` 1.4.8, pinned to Medusa 2.7.0 (this repo runs 2.22)
  - `medusa-recommend-product-plugin` 1.0.0, manual links only
  All three were last published in 2025, and none matches by attributes. Revisit the bought-together plugin for phase 3.
- The current product's attributes come from its own search index document, not from a new store route. A product missing from the index gets no row.
- The row has no loading placeholder (`fallback={null}`), and the heading is English only, like the rest of the product page.
- The carousel markup moved into `ProductRow` in `homepage-product-section.tsx`, shared with the homepage sections.

## Testing

Do not add tests unless the user asks for them. Manual check: one single with a player, one sealed box, one missing list, and one product with no attributes (fallback by category).
