import "server-only";
export const instant = false;

import { cacheLife, cacheTag } from "next/cache";
import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";
import { getCachedStoreRegion } from "./product-detail.server";
import { listDefaultBrowseProducts } from "./product-browse.server";
import { searchProducts } from "./product-search";
import {
  attributeFilter,
  filterCollectionProducts,
  PAGE_SIZE,
  requiresFullCollection,
} from "./collection-queries";
import { medusaTag } from "#lib/catalog/medusa-cache-tags";

export async function listProducts(categoryId?: string) {
  let region: string | undefined;
  try {
    region = await getCachedStoreRegion();
  } catch {
    /* Products remain browsable without prices. */
  }
  const products: HttpTypes.StoreProduct[] = [];
  for (let offset = 0; ;) {
    const response = await sdk.store.product.list({
      ...(categoryId ? { category_id: [categoryId] } : {}),
      ...(region ? { region_id: region } : {}),
      fields: region
        ? "*variants.calculated_price,+variants.inventory_quantity,+variants.metadata,+metadata,*type"
        : "+variants.inventory_quantity,+variants.metadata,+metadata,*type",
      limit: 100,
      offset,
    });
    products.push(...response.products);
    offset += response.products.length;
    if (!response.products.length || offset >= response.count) return products;
  }
}

export async function listDiscovery() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag(medusaTag.categories);
  const collections: HttpTypes.StoreCollection[] = [];
  const categories: HttpTypes.StoreProductCategory[] = [];
  for (let offset = 0; ;) {
    const response = await sdk.store.collection.list({
      limit: 100,
      offset,
      fields: "id,handle,title,+metadata",
    });
    collections.push(...response.collections);
    offset += response.collections.length;
    if (!response.collections.length || offset >= response.count) break;
  }
  for (let offset = 0; ;) {
    const response = await sdk.store.category.list({
      limit: 100,
      offset,
      fields: "id,handle,name,description,rank,parent_category_id,+metadata",
    });
    categories.push(...response.product_categories);
    offset += response.product_categories.length;
    if (!response.product_categories.length || offset >= response.count) break;
  }
  return { collections, categories };
}

export type FilterOption = {
  id: string;
  handle: string;
  name: string;
  description?: string;
  /** Collection share image from Medusa `metadata.image`. */
  image?: string;
  depth: number;
  /** Own ID plus every descendant ID. */
  ids: string[];
};

/** Enabled categories (in tree order, siblings by Medusa rank) and collections. Disabled categories hide their subtree. */
export async function listFilterOptions() {
  const { categories, collections } = await listDiscovery();
  function branch(parent: string | null, depth: number): FilterOption[] {
    return categories
      .filter((item) => (item.parent_category_id ?? null) === parent)
      .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
      .flatMap((item) => {
        if (!item.handle || item.metadata?.disabled) return [];
        const below = branch(item.id, depth + 1);
        const option = {
          id: item.id,
          handle: item.handle,
          name: item.name,
          description: item.description || undefined,
          depth,
          ids: [item.id, ...below.map(({ id }) => id)],
        };
        return [option, ...below];
      });
  }
  return {
    categories: branch(null, 0),
    collections: collections.flatMap((item): FilterOption[] => {
      if (!item.handle || item.metadata?.disabled) return [];
      const { description, image } = item.metadata ?? {};
      return [
        {
          id: item.id,
          handle: item.handle,
          name: item.title,
          description: typeof description === "string" ? description : undefined,
          // Optional; ignore hand-edited values that are not absolute URLs so pages never throw.
          image: typeof image === "string" && URL.canParse(image) ? image : undefined,
          depth: 0,
          ids: [item.id],
        },
      ];
    }),
  };
}

/** Breadcrumb trail for a category: its enabled ancestors root-first, then itself. Empty when hidden. */
export function categoryTrail(categories: FilterOption[], id: string) {
  const at = categories.findIndex((option) => option.id === id);
  const trail = at < 0 ? [] : [categories[at]];
  // Options are in tree order, so each ancestor is the nearest earlier option one level up.
  for (let index = at - 1; index >= 0 && trail[0].depth > 0; index--)
    if (categories[index].depth === trail[0].depth - 1) trail.unshift(categories[index]);
  return trail.map((option) => ({ label: option.name, href: `/categories/${option.handle}` }));
}

const indexedOrders: Record<string, NonNullable<HttpTypes.StoreSearchQuery["pagination"]>["order"]> = {
  newest: { created_at: "DESC" },
  oldest: { created_at: "ASC" },
  title: { title: "ASC" },
  "-title": { title: "DESC" },
};

export type IndexFilters = NonNullable<HttpTypes.StoreSearchQuery["filters"]>;

async function listIndexedProducts(
  index: IndexFilters,
  base: Pick<HttpTypes.StoreProductListParams, "category_id" | "collection_id" | "region_id" | "fields">,
  sort: string,
  take: number,
  skip: number,
) {
  const { hits, metadata } = await searchProducts<{ id: string }>({
    fields: ["id"],
    filters: index,
    pagination: { take, skip, order: indexedOrders[sort] },
    search_options: { count: "exact" },
  });
  const ids = hits.map(({ id }) => id);
  const products = ids.length
    ? (await sdk.store.product.list({ ...base, id: ids, limit: ids.length })).products
    : [];
  const byId = new Map(products.map((product) => [product.id, product]));
  return {
    products: ids.flatMap((id) => {
      const product = byId.get(id);
      return product ? [product] : [];
    }),
    count: metadata.count ?? skip + hits.length,
    scanned: hits.length,
  };
}

/** Latest season start year by product ID. Read from the search index because the Store API does not expose attributes. */
async function listSeasons() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag(medusaTag.products);
  const seasons: Record<string, number> = {};
  for (let skip = 0; ;) {
    const { hits, metadata } = await searchProducts<{ id: string; attributes?: string[] | null }>({
      fields: ["id", "attributes"],
      pagination: { take: 100, skip },
      search_options: { count: "exact" },
    });
    for (const { id, document } of hits) {
      // Admins type seasons freely: "2026/27", "2010/2011" and "2009" all start with the year.
      const years = (document?.attributes ?? []).flatMap((item) => item.match(/^season:\D*(\d{4})/)?.[1] ?? []);
      if (years.length) seasons[id] = Math.max(...years.map(Number));
    }
    skip += hits.length;
    if (!hits.length || skip >= (metadata.count ?? 0)) return seasons;
  }
}

async function loadFilterCandidates(
  base: Parameters<typeof listIndexedProducts>[1], index: IndexFilters | undefined, sort: string,
  /** The unfiltered default listing may be a minute old; price and stock filters need fresh data. */
  browse: boolean,
) {
  "use cache";
  cacheLife(browse ? { stale: 30, revalidate: 60, expire: 300 } : { stale: 0, revalidate: 5, expire: 30 });
  cacheTag(medusaTag.products);
  const all: HttpTypes.StoreProduct[] = [];
  for (let offset = 0; ;) {
    const result = index
      ? await listIndexedProducts(index, base, sort, 100, offset)
      : await sdk.store.product.list({ ...base, limit: 100, offset });
    all.push(...result.products);
    const scanned = "scanned" in result ? result.scanned : result.products.length;
    offset += scanned;
    if (!scanned || offset >= result.count) break;
  }
  return all;
}

/** Season sort and price, inventory and native scope filters need the full set of matching products. */
export async function listProductResults(
  filters: import("./collection-queries").CollectionFilters,
  scope: { category_id?: string[]; collection_id?: string[] } = {},
) {
  let region: string | undefined;
  try {
    region = await getCachedStoreRegion();
  } catch {
    /* Keep browsing available. */
  }
  const pricingUnavailable = !region;
  const invalidRange =
    !!filters.min && !!filters.max && Number(filters.min) > Number(filters.max);
  const effective = pricingUnavailable
    ? {
        ...filters,
        min: "",
        max: "",
        sort: ["price", "-price"].includes(filters.sort)
          ? filters.q ? "relevance" : "newest"
          : filters.sort,
      }
    : filters;
  const { q } = effective;
  const and = attributeFilter(effective.attr ?? []);
  const index: IndexFilters | undefined =
    q || and.length ? { ...(q ? { q } : {}), ...(and.length ? { $and: and } : {}) } : undefined;
  // Index hits are narrowed again by the Store API scope, so a page of hits can shrink.
  // shortcut: season sort loads every matching product, add a sortable season field to the search index past a few thousand.
  const bySeason = ["season", "-season"].includes(effective.sort);
  const requiresAll =
    bySeason ||
    (!invalidRange && requiresFullCollection(effective)) ||
    (index && (scope.category_id?.length || scope.collection_id?.length));
  const fields = region
    ? "*variants.calculated_price,+variants.inventory_quantity,+metadata,*type"
    : "+variants.inventory_quantity,+metadata,*type";
  const base = {
    ...(scope.category_id?.length ? { category_id: scope.category_id } : {}),
    ...(scope.collection_id?.length
      ? { collection_id: scope.collection_id }
      : {}),
    ...(region ? { region_id: region } : {}),
    fields,
  };
  if (requiresAll) {
    const browse = bySeason && !index && !effective.min && !effective.max && !effective.availability;
    const [all, seasons] = await Promise.all([
      loadFilterCandidates(base, index, effective.sort, browse),
      // Without seasons the listing falls back to newest first.
      bySeason ? listSeasons().catch(() => ({})) : {},
    ]);
    const unique = [
      ...new Map(all.map((product) => [product.id, product])).values(),
    ];
    const matched = filterCollectionProducts(
      unique,
      invalidRange ? { ...effective, min: "", max: "", availability: "" } : effective,
      seasons,
    );
    const page = Math.min(
      effective.page,
      Math.max(1, Math.ceil(matched.length / PAGE_SIZE)),
    );
    return {
      products: matched.slice(0, page * PAGE_SIZE),
      count: matched.length,
      page,
      pricingUnavailable,
      currency:
        all
          .flatMap((p) => p.variants ?? [])
          .find((v) => v.calculated_price?.currency_code)?.calculated_price
          ?.currency_code ?? undefined,
      stockAvailable: all.some((p) =>
        p.variants?.some(
          (v) =>
            v.manage_inventory === false ||
            typeof v.inventory_quantity === "number",
        ),
      ),
      invalidRange,
    };
  }
  const order =
    (
      {
        newest: "-created_at",
        oldest: "created_at",
        title: "title",
        "-title": "-title",
      } as Record<string, string>
    )[effective.sort] ?? "-created_at";
  // Load more: page N lists every product up to page N, so links, refresh and Back restore the whole grid.
  const loadPage = (page: number) => {
    const limit = page * PAGE_SIZE;
    if (index) return listIndexedProducts(index, base, effective.sort, limit, 0);
    if (page === 1 && effective.sort === "newest" && !invalidRange) {
      return listDefaultBrowseProducts(base);
    }
    return sdk.store.product.list({
        ...base,
        order,
        limit,
        offset: 0,
      });
  };
  let page = effective.page;
  let result = await loadPage(page);
  const lastPage = Math.max(1, Math.ceil(result.count / PAGE_SIZE));
  if (page > lastPage) {
    page = lastPage;
    result = await loadPage(page);
  }
  return {
    products: result.products,
    count: result.count,
    page,
    pricingUnavailable,
    currency:
      result.products
        .flatMap((p) => p.variants ?? [])
        .find((v) => v.calculated_price?.currency_code)?.calculated_price
        ?.currency_code ?? undefined,
    stockAvailable: result.products.some((p) =>
      p.variants?.some(
        (v) =>
          v.manage_inventory === false ||
          typeof v.inventory_quantity === "number",
      ),
    ),
    invalidRange,
  };
}

export type AttributeFacet = {
  handle: string;
  label: string;
  values: { value: string; count: number }[];
};

async function listAttributeDefinitions() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag(medusaTag.products);
  const { product_attributes } = await sdk.client.fetch<{
    product_attributes: { handle: string; label: string }[];
  }>("/store/product-attributes");
  return product_attributes;
}

type ListingFacets = {
  attributes: AttributeFacet[];
  /** Category names and collection titles that have products in the result set. */
  category: Set<string>;
  collection: Set<string>;
};

/**
 * Facets for the whole result set of the current search and scope, not just the
 * loaded page. Each group is counted without its own selection, so sibling
 * values stay visible; all queries go in one `/store/search` round-trip.
 * Values with no products are hidden, except selected ones so they can be cleared.
 * shortcut: the index stores category names and collection titles, so scope matches by name; index IDs if names collide.
 */
export async function listListingFacets(
  filters: import("./collection-queries").CollectionFilters,
  scope: IndexFilters[],
  picked: { category: IndexFilters[]; collection: IndexFilters[] },
): Promise<ListingFacets> {
  const definitions = await listAttributeDefinitions();
  const selected = [...new Set(filters.attr.map((item) => item.slice(0, item.indexOf(":"))))];
  type Skip = { attr?: string; group?: "category" | "collection" };
  const omits: Skip[] = [
    {},
    ...selected.map((attr) => ({ attr })),
    ...(picked.category.length ? [{ group: "category" as const }] : []),
    ...(picked.collection.length ? [{ group: "collection" as const }] : []),
  ];
  const query = ({ attr, group }: Skip) => {
    const and = [
      ...scope,
      ...(group === "category" ? [] : picked.category),
      ...(group === "collection" ? [] : picked.collection),
      ...attributeFilter(filters.attr, attr),
    ];
    return {
      entity: "product",
      fields: ["id"],
      filters: { ...(filters.q ? { q: filters.q } : {}), ...(and.length ? { $and: and } : {}) },
      pagination: { take: 1 },
      search_options: {
        facets: (["attributes", "category", "collection"] as const).map((field) => ({
          field,
          limit: 1000,
          sort: "count" as const,
        })),
      },
    };
  };
  const { results } = await sdk.client.fetch<HttpTypes.StoreSearchResponse<{ id: string }>>(
    "/store/search",
    { method: "POST", body: { queries: omits.map(query) } },
  );
  const valuesOf = (position: number, field: string) => {
    const facet = results[position]?.facets?.[field];
    return facet?.type === "value" ? facet.values.filter(({ count }) => count > 0) : [];
  };
  const names = (group: "category" | "collection") => {
    const own = omits.findIndex((omit) => omit.group === group);
    return new Set(valuesOf(Math.max(own, 0), group).map(({ value }) => value));
  };
  const counts = new Map<string, { value: string; count: number }[]>();
  omits.forEach(({ attr: own, group }, position) => {
    if (group) return;
    for (const { value, count } of valuesOf(position, "attributes")) {
      const handle = value.slice(0, value.indexOf(":"));
      // Unselected attributes read the fully filtered query; selected ones read their own.
      if (own ? handle !== own : selected.includes(handle)) continue;
      counts.set(handle, [...(counts.get(handle) ?? []), { value: value.slice(handle.length + 1), count }]);
    }
  });
  const attributes = definitions.flatMap(({ handle, label }) => {
    const counted = counts.get(handle) ?? [];
    const seen = new Set(counted.map(({ value }) => value));
    const kept = filters.attr
      .filter((item) => item.startsWith(`${handle}:`))
      .map((item) => item.slice(handle.length + 1))
      .filter((value) => !seen.has(value))
      .map((value) => ({ value, count: 0 }));
    const values = [...counted, ...kept];
    return values.length ? [{ handle, label, values }] : [];
  });
  return { attributes, category: names("category"), collection: names("collection") };
}
