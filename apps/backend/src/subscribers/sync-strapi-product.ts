import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { syncProduct } from "../integrations/strapi/product-sync";

let warnedUnconfigured = false;

export default async function syncStrapiProduct({
  event,
  container,
}: SubscriberArgs<{ id: string } | { id: string }[]>) {
  const url = process.env.BACKEND_STRAPI_SYNC_URL;
  const token = process.env.BACKEND_STRAPI_SYNC_TOKEN;
  if (!url || !token) {
    // Unconfigured environments (e.g. local dev) skip CMS sync instead of failing every product event.
    if (!warnedUnconfigured)
      container
        .resolve(ContainerRegistrationKeys.LOGGER)
        .warn("Strapi synchronization is not configured; product sync skipped");
    warnedUnconfigured = true;
    return;
  }
  const entries = Array.isArray(event.data) ? event.data : [event.data];
  for (const item of entries) {
    if (!item?.id) continue;
    const productId = item.id;
    try {
      await syncProduct(productId, container);
    } catch {
      container
        .resolve(ContainerRegistrationKeys.LOGGER)
        .error(
          `Strapi product sync failed for ${productId}; event will be retried`,
        );
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        `Strapi product sync failed for ${productId}`,
      );
    }
  }
}
export const config: SubscriberConfig = {
  event: ["product.created", "product.updated"],
  context: { subscriberId: "sync-strapi-product" },
};
