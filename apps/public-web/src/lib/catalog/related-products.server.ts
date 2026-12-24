import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";
import { stockStatus } from "./collection-queries";
import { getHomepageProducts } from "./homepage-product-data";
import { searchProducts } from "./product-search";
import type { IndexFilters } from "./shop-data.server";
import { medusaTag } from "#lib/catalog/medusa-cache-tags";

type Indexed = { attributes?: string[] | null; collection?: string | null; category?: string[] | null };

const SHOWN = 8;

/**
 * "You may also like": same player, then same collection, then same team, then a shared category.
 * shortcut: the index stores category names, not depth, so the last rank can match a broad parent category.
 */
export async function getRelatedProducts(productId: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(medusaTag.products);
  const { hits: [hit] } = await searchProducts<Indexed>({
    fields: ["attributes", "collection", "category"],
    filters: { id: productId },
    pagination: { take: 1 },
    search_options: { count: "none" },
  });
  const self = hit?.document;
  if (!self) return [];
  const values = (handle: string) => (self.attributes ?? []).filter((value) => value.startsWith(`${handle}:`));
  const ranks: IndexFilters[] = [
    ...(values("player").length ? [{ attributes: { $overlaps: values("player") } }] : []),
    ...(self.collection ? [{ collection: self.collection }] : []),
    ...(values("team").length ? [{ attributes: { $overlaps: values("team") } }] : []),
    ...(self.category?.length ? [{ category: { $overlaps: self.category } }] : []),
  ];
  if (!ranks.length) return [];
  const { results } = await sdk.client.fetch<HttpTypes.StoreSearchResponse<{ id: string }>>("/store/search", {
    method: "POST",
    body: {
      queries: ranks.map((rank) => ({
        entity: "product",
        fields: ["id"],
        filters: { $and: [rank, { id: { $ne: productId } }] },
        pagination: { take: 12 },
        search_options: { count: "none" },
      })),
    },
  });
  const ids = [...new Set(results.flatMap(({ hits }) => hits.map(({ id }) => id)))];
  const products = await getHomepageProducts(ids);
  const inStock = products.filter((product) => stockStatus(product) !== "out-of-stock");
  // Sold-out items only fill a thin row, after every in-stock one.
  return (inStock.length >= 4 ? inStock : [...inStock, ...products.filter((product) => !inStock.includes(product))]).slice(0, SHOWN);
}
