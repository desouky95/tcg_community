import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import {
  filterQuery,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import {
  listAttributeFacets,
  listProductResults,
  type FilterOption,
  type IndexFilters,
} from "../../../../src/lib/catalog/shop-data.server";
import type { Facets } from "./filter-fields";
import { ProductListing } from "./product-listing";

/** Index filter matching category names or collection titles, since the search index stores those. */
export function indexScope(
  field: "category" | "collection",
  options: FilterOption[],
  ids: string[],
): IndexFilters[] {
  const names = options.filter(({ id }) => ids.includes(id)).map(({ name }) => name);
  // `category` is an array field in the index, `collection` a single keyword.
  const operator = field === "category" ? "$overlaps" : "$in";
  return names.length ? [{ [field]: { [operator]: names } }] : [];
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
  /** The page scope as search index filters, for attribute counts. */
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
  const facetScope = [
    ...scopeIndex,
    ...indexScope("category", facets.categories ?? [], categoryIds),
    ...indexScope("collection", facets.collections ?? [], collectionIds),
  ];

  // Attribute groups are hidden when facets fail; products still list.
  const attributesPromise = listAttributeFacets(applied, facetScope).catch(
    () => [],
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
  return (
    <ProductListing
      result={result}
      filters={applied}
      facets={{ ...facets, attributes: await attributesPromise }}
      from={from}
    />
  );
}
