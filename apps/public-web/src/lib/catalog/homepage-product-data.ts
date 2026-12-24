import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createHomepageProductQueries } from "./homepage-product-queries";
import { sdk } from "../clients/medusa";
import { medusaTag } from "#lib/catalog/medusa-cache-tags";

const queries = createHomepageProductQueries(
  sdk,
  process.env.NEXT_PUBLIC_DEFAULT_REGION,
);
export async function getHomepageProducts(ids: string[]) {
  // "use cache";
  // cacheLife("hours");
  const result = await queries.selected(ids);
  if (result.kind === "unavailable") throw new Error("Products unavailable");
  return result.products;
}

/** Newest products across the whole store. */
export async function getLatestProducts(limit: number) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  cacheTag(medusaTag.products);
  const result = await queries.latest(undefined, limit);
  if (result.kind === "unavailable") throw new Error("Products unavailable");
  return result.products;
}

export async function getProductsByCollection(
  collection: string | null | undefined,
  limit: number,
) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  cacheTag(medusaTag.products);
  const result = await queries.getProductsByCollections(collection, limit);
  if (result.kind === "unavailable") throw new Error("Products unavailable");
  return result.products;
}

/** Products filed in any of these categories (pass a category plus its sub-categories). */
export async function getProductsByCategory(categories: string[], limit: number) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  cacheTag(medusaTag.products);
  const result = await queries.getProductsByCategory(categories, limit);
  if (result.kind === "unavailable") throw new Error("Products unavailable");
  return result.products;
}
