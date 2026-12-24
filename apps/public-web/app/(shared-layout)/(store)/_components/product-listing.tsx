import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { EmptyStatePanel } from "@tcg/ui-web/components/patterns/empty-state-panel";
import { X } from "lucide-react";
import Link from "next/link";
import { ShopProductCard } from "../../../../src/components/shop-product-card";
import {
  filterQuery,
  PAGE_SIZE,
  quickAddVariant,
  stockStatus,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import { productCardPriceView } from "../../../../src/components/product-card-price";
import { getPromotionBadges } from "../../../../src/lib/catalog/promotion-badges.server";
import { getMissingListVisuals } from "../../../../src/lib/catalog/product-card-visuals.server";
import type {
  FilterOption,
  listProductResults,
} from "../../../../src/lib/catalog/shop-data.server";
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
/** Removable chips for every active filter, each linking to the listing without it. */
function activeChips(filters: CollectionFilters, facets: Facets, currency?: string) {
  const url = (overrides: Partial<CollectionFilters>) =>
    filterQuery({ ...filters, ...overrides });
  const selectionChips = (
    key: "category" | "collection",
    options: FilterOption[] = [],
  ) =>
    options
      .filter(({ handle }) => filters[key].includes(handle))
      .map(({ handle, name }) => ({
        label: name,
        href: url({
          [key]: filters[key].filter((item) => item !== handle),
          page: 1,
        }),
      }));
  return [
    ...(filters.q
      ? [{ label: `Search: ${filters.q}`, href: url({ q: "", page: 1 }) }]
      : []),
    ...selectionChips("category", facets.categories),
    ...selectionChips("collection", facets.collections),
    ...filters.attr.map((item) => {
      const handle = item.slice(0, item.indexOf(":"));
      const label = facets.attributes?.find((group) => group.handle === handle)?.label ?? handle;
      return {
        label: `${label}: ${item.slice(handle.length + 1)}`,
        href: url({ attr: filters.attr.filter((other) => other !== item), page: 1 }),
      };
    }),
    ...(filters.min
      ? [
          {
            label: `Min ${currency?.toUpperCase() ?? ""} ${filters.min}`,
            href: url({ min: "", page: 1 }),
          },
        ]
      : []),
    ...(filters.max
      ? [
          {
            label: `Max ${currency?.toUpperCase() ?? ""} ${filters.max}`,
            href: url({ max: "", page: 1 }),
          },
        ]
      : []),
    ...(filters.availability
      ? [
          {
            label:
              filters.availability === "in-stock" ? "In stock" : "Out of stock",
            href: url({ availability: "", page: 1 }),
          },
        ]
      : []),
  ];
}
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
  const chips = activeChips(filters, facets, currency);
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
        <p className="text-sm text-wax-muted lg:order-first" aria-live="polite">
          {count} {count === 1 ? "product" : "products"}
        </p>
        <SortSelect
          id="listing-sort"
          priceAvailable={priceAvailable}
          className="hidden items-center gap-3 lg:flex"
        />
      </div>
      {chips.length > 0 && (
        <div
          aria-label="Active filters"
          className="mb-6 flex flex-wrap items-center gap-2"
        >
          {chips.map((chip) => (
            <Button
              key={chip.href}
              asChild
              variant="outline"
              size="sm"
              className="wrap-anywhere font-semibold"
            >
              <Link href={chip.href}>
                {chip.label}
                <X size={14} aria-hidden="true" />
                <span className="sr-only">(remove filter)</span>
              </Link>
            </Button>
          ))}
          <TextLink asChild className="px-2 text-sm">
            <Link href="?">Clear all</Link>
          </TextLink>
        </div>
      )}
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
              : chips.length
                ? "No products match your filters"
                : "No products here yet"
          }
          description={
            filters.q
              ? "Try a different search or clear your filters."
              : chips.length
                ? "Try adjusting or clearing your filters."
                : "Check back soon for new releases."
          }
          action={
            chips.length > 0 && (
              <TextLink asChild>
                <Link href="?">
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
