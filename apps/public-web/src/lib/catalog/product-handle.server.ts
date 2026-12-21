import "server-only";
import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";

/** First record a store list returns. Null when none matches; undefined when Medusa is unreachable. */
async function findFirst<T>(path: string, key: string, query: Record<string, string>): Promise<T | null | undefined> {
  try {
    const result = await sdk.client.fetch<Record<string, T[]>>(path, {
      query: { ...query, limit: 1 },
      signal: AbortSignal.timeout(3000),
    });
    return result[key][0] ?? null;
  } catch (error) {
    console.error(`Unable to look up ${path}`, error);
    return undefined;
  }
}

/** Handle for a product ID or handle. Null when no published product matches; undefined when Medusa is unreachable. */
export async function productHandle(identifier: string) {
  const field = identifier.startsWith("prod_") ? "id" : "handle";
  const product = await findFirst<HttpTypes.StoreProduct>("/store/products", "products", { [field]: identifier, fields: "handle" });
  return product && product.handle;
}

/** True only when Medusa confirms that no enabled category or collection has this handle. */
export async function listingMissing(kind: string, handle: string) {
  const [path, key] = kind === "categories" ? ["/store/product-categories", "product_categories"] : ["/store/collections", "collections"];
  const listing = await findFirst<{ metadata?: Record<string, unknown> | null }>(path, key, { handle, fields: "id,+metadata" });
  // shortcut: a category under a disabled parent still answers 200 with noindex; load ancestors if that starts to matter.
  return listing === null || !!listing?.metadata?.disabled;
}
