import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "../clients/medusa";
import { PAGE_SIZE } from "./collection-queries";
import { medusaTag } from "#lib/catalog/medusa-cache-tags";

export async function listDefaultBrowseProducts(
  query: NonNullable<Parameters<typeof sdk.store.product.list>[0]>,
) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag(medusaTag.products);
  return sdk.store.product.list({
    ...query,
    order: "-created_at",
    limit: PAGE_SIZE,
    offset: 0,
  });
}
