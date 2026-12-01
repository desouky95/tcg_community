import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";

export async function searchProducts<T>(
  query: Omit<HttpTypes.StoreSearchQuery, "entity">,
  signal?: AbortSignal,
) {
  const { results } = await sdk.client.fetch<HttpTypes.StoreSearchResponse<T>>(
    "/store/search",
    { method: "POST", body: { entity: "product", ...query }, signal },
  );
  const result = results[0];
  if (!result) throw new Error("Medusa did not return product search results");
  return result;
}
