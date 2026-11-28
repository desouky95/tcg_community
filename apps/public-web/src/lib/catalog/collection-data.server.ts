import "server-only";
import { cacheLife } from "next/cache";
import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";
import { getCachedStoreRegion } from "./product-detail.server";
import { listDefaultBrowseProducts } from "./product-browse.server";
import { lowestProductPrice } from "./homepage-product-queries";
import {
  filterCollectionProducts,
  PAGE_SIZE,
  requiresFullCollection,
  stockStatus,
  type CollectionFilters,
} from "./collection-queries";

async function findCollection(handle: string) {
  "use cache";
  cacheLife("hours");
  const { collections } = await sdk.store.collection.list({ handle, limit: 1 });
  return collections.find((item) => item.handle === handle);
}

export async function getCollection(
  handle: string,
  filters: CollectionFilters,
) {
  try {
    const collection = await findCollection(handle);
    if (!collection) return { kind: "not-found" as const };
    const region = await getCachedStoreRegion().catch(() => undefined);
    const base = {
      collection_id: [collection.id],
      ...(region ? { region_id: region } : {}),
      fields: region
        ? "*variants.calculated_price,+variants.inventory_quantity,+variants.metadata,+metadata,*type"
        : "+variants.inventory_quantity,+variants.metadata,+metadata,*type",
    };
    const priceAvailable = !!region;
    if (requiresFullCollection(filters)) {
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
      const filtered = filterCollectionProducts(all, filters);
      const page = Math.min(
        filters.page,
        Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
      );
      return {
        kind: "ready" as const,
        collection,
        products: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
        count: filtered.length,
        page,
        priceAvailable: all.some(lowestProductPrice),
        stockAvailable: all.some((product) => stockStatus(product) !== undefined),
      };
    }

    const order =
      ({
        newest: "-created_at",
        oldest: "created_at",
        title: "title",
        "-title": "-title",
      } as Record<string, string>)[filters.sort] ?? "-created_at";
    let page = filters.page;
    let result = page === 1 && filters.sort === "newest"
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
      kind: "ready" as const,
      collection,
      products: result.products,
      count: result.count,
      page,
      priceAvailable,
      stockAvailable: result.products.some(
        (product) => stockStatus(product) !== undefined,
      ),
    };
  } catch {
    return { kind: "unavailable" as const };
  }
}
