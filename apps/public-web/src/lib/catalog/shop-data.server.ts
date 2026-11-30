import "server-only";
export const instant = false;

import { cacheLife } from "next/cache";
import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";
import { getCachedStoreRegion } from "./product-detail.server";
import { listDefaultBrowseProducts } from "./product-browse.server";
import {
  filterCollectionProducts,
  PAGE_SIZE,
  requiresFullCollection,
} from "./collection-queries";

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
      fields: "id,handle,name,description,parent_category_id,+metadata",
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
  depth: number;
  /** Own ID plus every descendant ID. */
  ids: string[];
};

/** Enabled categories (in tree order) and collections. Disabled categories hide their subtree. */
export async function listFilterOptions() {
  const { categories, collections } = await listDiscovery();
  function branch(parent: string | null, depth: number): FilterOption[] {
    return categories
      .filter((item) => (item.parent_category_id ?? null) === parent)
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
      const description = item.metadata?.description;
      return [
        {
          id: item.id,
          handle: item.handle,
          name: item.title,
          description: typeof description === "string" ? description : undefined,
          depth: 0,
          ids: [item.id],
        },
      ];
    }),
  };
}

/** Price and inventory filtering must see every product; native ordering can page at the API. */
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
          ? "newest"
          : filters.sort,
      }
    : filters;
  const requiresAll = !invalidRange && requiresFullCollection(effective);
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
    const all: HttpTypes.StoreProduct[] = [];
    for (let offset = 0; ;) {
      const result = await sdk.store.product.list({
        ...base,
        limit: 100,
        offset,
      });
      all.push(...result.products);
      offset += result.products.length;
      if (!result.products.length || offset >= result.count) break;
    }
    const unique = [
      ...new Map(all.map((product) => [product.id, product])).values(),
    ];
    const matched = filterCollectionProducts(unique, effective);
    const page = Math.min(
      effective.page,
      Math.max(1, Math.ceil(matched.length / PAGE_SIZE)),
    );
    return {
      products: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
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
  let page = effective.page;
  let result = page === 1 && effective.sort === "newest" && !invalidRange
    ? await listDefaultBrowseProducts(base)
    : await sdk.store.product.list({
        ...base,
        order,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      });
  const lastPage = Math.max(1, Math.ceil(result.count / PAGE_SIZE));
  if (page > lastPage) {
    page = lastPage;
    result = await sdk.store.product.list({
      ...base,
      order,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });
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
