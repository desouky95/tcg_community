import {
  filterQuery,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import { listProductResults } from "../../../../src/lib/catalog/shop-data.server";
import type { Facets } from "./filter-drawer";
import { ProductListing } from "./product-listing";

/** Resolves URL handles to IDs, then renders the listing. Unknown handles are ignored. */
export async function ListingProducts({
  filters,
  facets,
  scope = {},
}: {
  filters: CollectionFilters;
  facets: Facets;
  scope?: { category_id?: string[]; collection_id?: string[] };
}) {
  const categories = (facets.categories ?? []).filter(({ handle }) =>
    filters.category.includes(handle),
  );
  const collections = (facets.collections ?? []).filter(({ handle }) =>
    filters.collection.includes(handle),
  );
  const applied = {
    ...filters,
    category: categories.map(({ handle }) => handle),
    collection: collections.map(({ handle }) => handle),
  };
  const categoryIds = [...new Set(categories.flatMap(({ ids }) => ids))];
  const collectionIds = collections.map(({ id }) => id);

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
        <a
          href={filterQuery(applied)}
          className="focus-ring mt-4 inline-block font-semibold underline underline-offset-4"
        >
          Try again
        </a>
      </div>
    );
  }
  return (
    <ProductListing result={result} filters={applied} facets={facets} />
  );
}
