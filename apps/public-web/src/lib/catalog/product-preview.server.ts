import "server-only";
import type { HttpTypes } from "@medusajs/types";
import { cookies, draftMode } from "next/headers";
import { sdk } from "../clients/medusa";
import { getCachedStoreRegion } from "./product-detail.server";

export const previewCookie = "product_preview";

/** Product for an admin preview token, any status. Null when the token is invalid or expired. */
export async function fetchPreviewProduct(token: string) {
  const regionId = await getCachedStoreRegion().catch(() => undefined);
  try {
    const { product } = await sdk.client.fetch<{ product: HttpTypes.StoreProduct }>("/store/product-preview", {
      query: { token, ...(regionId ? { region_id: regionId } : {}) },
    });
    return { product, regionId };
  } catch {
    return null;
  }
}

/** Draft-mode preview of `identifier` (handle or ID) opened through `/api/preview`; null otherwise. */
export async function getPreviewProductDetail(identifier: string) {
  if (!(await draftMode()).isEnabled) return null;
  const token = (await cookies()).get(previewCookie)?.value;
  const preview = token && (await fetchPreviewProduct(token));
  if (!preview || (preview.product.handle !== identifier && preview.product.id !== identifier)) return null;
  return { kind: "ready" as const, ...preview, preview: true as const };
}
