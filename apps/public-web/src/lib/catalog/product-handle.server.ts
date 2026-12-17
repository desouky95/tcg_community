import "server-only";
import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";

/** Handle for a product ID. Undefined when unknown or Medusa is unreachable; the product page still resolves IDs. */
export async function productHandle(id: string) {
  try {
    const { products } = await sdk.client.fetch<HttpTypes.StoreProductListResponse>("/store/products", {
      query: { id, fields: "handle", limit: 1 },
      signal: AbortSignal.timeout(3000),
    });
    return products[0]?.handle;
  } catch (error) {
    console.error("Unable to resolve the product handle", error);
    return undefined;
  }
}
