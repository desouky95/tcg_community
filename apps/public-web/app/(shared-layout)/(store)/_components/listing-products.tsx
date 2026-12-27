import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import {
  filterQuery,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import {
  listListingFacets,
  listProductResults,
  type FilterOption,
  type IndexFilters,
} from "../../../../src/lib/catalog/shop-data.server";
import type { Facets } from "./filter-fields";
import { ProductListing } from "./product-listing";

/** Index filter matching category IDs or collection titles, since the search index stores those. */
export function indexScope(
  field: "category" | "collection",
  options: FilterOption[],
  ids: string[],
): IndexFilters[] {
  if (!ids.length) return [];
  // `category_ids` is an array field in the index, `collection` a single keyword.
  if (field === "category") return [{ category_ids: { $overlaps: ids } }];
  const titles = options.filter(({ id }) => ids.includes(id)).map(({ name }) => name);
  return [{ collection: { $in: titles } }];
}

/** Resolves URL handles to IDs, then renders the listing. Unknown handles are ignored; unknown attributes match nothing. */
export async function ListingProducts({
  filters,
  facets,
  scope = {},
  scopeIndex = [],
  from,
}: {
  filters: CollectionFilters;
  facets: Omit<Facets, "attributes">;
  scope?: { category_id?: string[]; collection_id?: string[] };
  /** The page scope as search index filters, for facet counts. */
  scopeIndex?: IndexFilters[];
  /** Passed to product links; see ProductListing. */
  from?: string;
}) {
  const categories = (facets.categories ?? []).filter(({ handle }) =>
    filters.category.includes(handle),
  );
  const collections = (facets.collections ?? []).filter(({ handle }) =>
    filters.collection.includes(handle),
  );
  const categoryIds = [...new Set(categories.flatMap(({ ids }) => ids))];
  const collectionIds = collections.map(({ id }) => id);
  const applied = {
    ...filters,
    category: categories.map(({ handle }) => handle),
    collection: collections.map(({ handle }) => handle),
  };
  const picked = {
    category: indexScope("category", facets.categories ?? [], categoryIds),
    collection: indexScope("collection", facets.collections ?? [], collectionIds),
  };

  // On failure attribute groups are hidden and category/collection options stay unfiltered; products still list.
  const facetsPromise = listListingFacets(applied, scopeIndex, picked).catch(
    () => undefined,
  );
  let result;
  try {
    result = await listProductResults(applied, {
      ...(categoryIds.length ? { category_id: categoryIds } : {}),
      ...(collectionIds.length ? { collection_id: collectionIds } : {}),
      ...scope,
    });
  } catch {
    return (
      <div className="mt-6 border-y border-wax-line py-12">
        <p>Products are temporarily unavailable. Please try again later.</p>
        <TextLink href={filterQuery(applied)} className="mt-4">
          Try again
        </TextLink>
      </div>
    );
  }
  const counted = await facetsPromise;
  // Keep an option when it, a sub-category, or the current selection has products here.
  const present = (
    options: FilterOption[] | undefined,
    hasProducts: ((option: FilterOption) => boolean) | undefined,
    chosen: string[],
  ) =>
    hasProducts
      ? options?.filter((option) => chosen.includes(option.handle) || hasProducts(option))
      : options;
  return (
    <ProductListing
      result={result}
      filters={applied}
      facets={{
        categories: present(
          facets.categories,
          counted && (({ ids }) => ids.some((id) => counted.category.has(id))),
          applied.category,
        ),
        collections: present(
          facets.collections,
          counted && (({ name }) => counted.collection.has(name)),
          applied.collection,
        ),
        attributes: counted?.attributes ?? [],
      }}
      from={from}
    />
  );
}
