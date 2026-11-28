import "server-only";
export const instant = false;

import { cacheLife } from "next/cache";
import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";
import { getCachedStoreRegion } from "./product-detail.server";
import { listDefaultBrowseProducts } from "./product-browse.server";
import { getShopNavigation } from "./shop-navigation.server";
import { browseDestination, productMatchesDestination } from "./navigation-destinations";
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
  cacheLife("hours");
  const collections: HttpTypes.StoreCollection[] = [];
  const categories: HttpTypes.StoreProductCategory[] = [];
  for (let offset = 0; ;) {
    const response = await sdk.store.collection.list({
      limit: 100,
      offset,
      fields: "*",
    });
    collections.push(...response.collections);
    offset += response.collections.length;
    if (!response.collections.length || offset >= response.count) break;
  }
  for (let offset = 0; ;) {
    const response = await sdk.store.category.list({ limit: 100, offset });
    categories.push(...response.product_categories);
    offset += response.product_categories.length;
    if (!response.product_categories.length || offset >= response.count) break;
  }
  return { collections, categories };
}

export async function findCategory(handle: string) {
  "use cache";
  cacheLife("hours");
  const { product_categories } = await sdk.store.category.list({
    handle,
    limit: 1,
  });
  const category = product_categories.find((item) => item.handle === handle);
  if (!category) return undefined;
  const { product_category } = await sdk.store.category.retrieve(category.id, {
    include_descendants_tree: true,
    fields: "*category_children",
  });
  return product_category;
}

export function categoryTreeIds(
  category: HttpTypes.StoreProductCategory,
): string[] {
  const ids = new Set<string>();
  const pending = [category];
  while (pending.length) {
    const current = pending.pop()!;
    if (ids.has(current.id)) continue;
    ids.add(current.id);
    pending.push(...(current.category_children ?? []));
  }
  return [...ids];
}

async function navigationCategoryValues() {
  const categories = await getShopNavigation();
  const values = new Map<string, string[]>();
  function visit(category: (typeof categories)[number], parents: string[]) {
    const terms = [...parents, category.name];
    values.set(category.id, terms);
    for (const child of category.children) visit(child, terms);
  }
  for (const category of categories) visit(category, []);
  return values;
}

/** Price and inventory filtering must see every product; native ordering can page at the API. */
export async function listProductResults(
  filters: import("./collection-queries").CollectionFilters,
  categoryIds?: string[],
) {
  let region: string | undefined;
  try {
    region = await getCachedStoreRegion();
  } catch {
    /* Keep browsing available. */
  }
  console.log("LIST PRODUCT",region)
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
  const destination = effective.browse ? browseDestination(effective.browse) : undefined;
  const requiresAll = Boolean(destination) || (!invalidRange && requiresFullCollection(effective));
  const productFields = region
    ? "*variants.calculated_price,+variants.inventory_quantity,+metadata,*type"
    : "+variants.inventory_quantity,+metadata,*type";
  const needsCategories = destination === "missing-cards" || destination === "missing-stickers";
  const fields = needsCategories ? `${productFields},*categories` : productFields;
  const base = {
    ...(categoryIds?.length ? { category_id: categoryIds } : {}),
    ...(region ? { region_id: region } : {}),
    fields,
  };
  if (requiresAll) {
    const categoryValues = needsCategories ? await navigationCategoryValues() : new Map<string, string[]>();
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
    const releaseCutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const scoped = destination
      ? unique.filter((product) => productMatchesDestination(product, destination, releaseCutoff, categoryValues))
      : unique;
    const matched = filterCollectionProducts(scoped, effective);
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
