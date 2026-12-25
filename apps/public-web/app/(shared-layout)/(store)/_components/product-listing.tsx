import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { EmptyStatePanel } from "@tcg/ui-web/components/patterns/empty-state-panel";
import Link from "next/link";
import { ShopProductCard } from "../../../../src/components/shop-product-card";
import {
  activeCount,
  filterQuery,
  PAGE_SIZE,
  quickAddVariant,
  stockStatus,
  withoutFilters,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import { productCardPriceView } from "../../../../src/components/product-card-price";
import { getPromotionBadges } from "../../../../src/lib/catalog/promotion-badges.server";
import { getMissingListVisuals } from "../../../../src/lib/catalog/product-card-visuals.server";
import type { listProductResults } from "../../../../src/lib/catalog/shop-data.server";
import { ActiveFilters } from "./active-filters";
import { FilterDrawer } from "./filter-drawer";
import type { Facets } from "./filter-fields";
import { ListingProductLink } from "./listing-product-link";
import { FilterPanel, ListingFilters, LoadMore, SortSelect } from "./listing-filters";

type Results = Awaited<ReturnType<typeof listProductResults>>;
const sortLabels: Record<string, string> = {
  relevance: "Relevance",
  "-season": "Season: new to old",
  season: "Season: old to new",
  newest: "Newest",
  oldest: "Oldest",
  title: "A–Z",
  "-title": "Z–A",
  price: "Price: low to high",
  "-price": "Price: high to low",
};
export async function ProductListing({
  result,
  filters,
  facets,
  from,
}: {
  result: Results;
  filters: CollectionFilters;
  facets: Facets;
  /** Listing the shopper came from, e.g. `category=<handle>`, so the product breadcrumb can show it. */
  from?: string;
}) {
  const {
    products,
    count,
    page,
    currency,
    pricingUnavailable,
    stockAvailable,
    invalidRange,
  } = result;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const [visuals, badges] = await Promise.all([getMissingListVisuals(products), getPromotionBadges()]);
  const url = (overrides: Partial<CollectionFilters>) =>
    filterQuery({ ...filters, ...overrides });
  const filtered = activeCount(filters) > 0;
  const priceAvailable = !pricingUnavailable;
  const stock = stockAvailable || !!filters.availability;
  return (
    <ListingFilters filters={filters}>
      {pricingUnavailable && (
        <div
          role="status"
          className="mt-5 rounded-md border border-wax-line p-4 text-sm"
        >
          Prices are temporarily unavailable for your region. Products can still
          be browsed.{" "}
          <TextLink href={url({ page: 1 })}>Try again</TextLink>
        </div>
      )}
      {invalidRange && (
        <p role="alert" className="mt-4 text-sm font-semibold">
          Minimum price must not exceed maximum price. Correct it in the price
          filter.
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-wax-line py-4">
        <div className="flex flex-wrap items-center gap-4">
          <FilterDrawer
            key={JSON.stringify(filters)}
            facets={facets}
            priceAvailable={priceAvailable}
            stockAvailable={stock}
            currency={currency}
          />
          <span className="text-sm lg:hidden">
            Sort:{" "}
            {pricingUnavailable && ["price", "-price"].includes(filters.sort)
              ? `${filters.q ? "Relevance" : "Newest"} (price unavailable)`
              : sortLabels[filters.sort]}
          </span>
        </div>
        <p id="listing-count" tabIndex={-1} className="focus-ring text-sm text-wax-muted lg:order-first" aria-live="polite">
          {count} {count === 1 ? "product" : "products"}
        </p>
        <SortSelect
          id="listing-sort"
          priceAvailable={priceAvailable}
          className="hidden items-center gap-3 lg:flex"
        />
      </div>
      <ActiveFilters facets={facets} currency={currency} emptyFocusId="listing-count" />
      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-10 xl:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="hidden lg:sticky lg:top-8 lg:block">
        <FilterPanel
          key={`${filters.min}|${filters.max}`}
          facets={facets}
          priceAvailable={priceAvailable}
          stockAvailable={stock}
          currency={currency}
        />
      </aside>
      <div className="transition-opacity duration-200 group-data-pending/listing:opacity-50 motion-reduce:transition-none">
      {products.length ? (
        <div id="listing-products" className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-6 lg:grid-cols-3">
          {products.map((product, index) => {
            return (
              <ShopProductCard
                key={product.id}
                Link={ListingProductLink}
                href={`/shop/${product.handle}`}
                data-from={from}
                title={product.title}
                productType={product.type?.value}
                image={product.thumbnail}
                isMissingList={product.metadata?.type === "missing_list"}
                missingListVisuals={visuals[product.id]}
                soldOut={stockStatus(product) === "out-of-stock"}
                imageLoading={index < 4 ? "eager" : "lazy"}
                imageProps={index === 0 ? { fetchPriority: "high" } : undefined}
                price={productCardPriceView(product, badges)}
                wishlistVariantId={product.variants?.[0]?.id}
                quickAdd={quickAddVariant(product)}
              />
            );
          })}
        </div>
      ) : (
        <>
        {/* Search engines treat an empty listing as a soft 404; React hoists this to the head. */}
        <meta name="robots" content="noindex, follow" />
        <EmptyStatePanel
          title={
            filters.q
              ? "No products match your search"
              : filtered
                ? "No products match your filters"
                : "No products here yet"
          }
          description={
            filters.q
              ? "Try a different search or clear your filters."
              : filtered
                ? "Try adjusting or clearing your filters."
                : "Check back soon for new releases."
          }
          action={
            (filters.q || filtered) && (
              <TextLink asChild>
                <Link href={filters.q ? "?" : url(withoutFilters(filters))}>
                  {filters.q ? "Clear search and filters" : "Clear filters"}
                </Link>
              </TextLink>
            )
          }
        />
        </>
      )}
      {pages > 1 && (
        <LoadMore
          href={page < pages ? url({ page: page + 1 }) : undefined}
          shown={products.length}
          total={count}
        />
      )}
      </div>
      </div>
    </ListingFilters>
  );
}
