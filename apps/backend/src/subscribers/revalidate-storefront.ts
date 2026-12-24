import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

let warnedUnconfigured = false;

/** Tells the storefront which catalog data changed; it maps the event to cache tags (`apps/public-web/src/lib/catalog/medusa-cache-tags.ts`). */
export default async function revalidateStorefront({ event, container }: SubscriberArgs<unknown>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  // Server-to-server origin; in Docker the public origin is not reachable from this container.
  const url = process.env.BACKEND_STOREFRONT_INTERNAL_URL || process.env.BACKEND_STOREFRONT_URL;
  const secret = process.env.BACKEND_STOREFRONT_REVALIDATE_SECRET;
  if (!url || !secret) {
    if (!warnedUnconfigured) logger.warn("Storefront revalidation is not configured; catalog changes wait for cache expiry");
    warnedUnconfigured = true;
    return;
  }
  try {
    const response = await fetch(new URL("/api/revalidate/medusa", url), {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ event: event.name }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) logger.warn(`Storefront revalidation for ${event.name} failed (${response.status})`);
  } catch {
    // Not retried: the storefront cache still expires on its own lifetime.
    logger.warn(`Storefront revalidation for ${event.name} could not reach the storefront`);
  }
}

export const config: SubscriberConfig = {
  event: [
    "product.created",
    "product.updated",
    "product.deleted",
    "product-variant.created",
    "product-variant.updated",
    "product-variant.deleted",
    "product-option.created",
    "product-option.updated",
    "product-option.deleted",
    "product-type.created",
    "product-type.updated",
    "product-type.deleted",
    "product-tag.created",
    "product-tag.updated",
    "product-tag.deleted",
    "product-category.created",
    "product-category.updated",
    "product-category.deleted",
    "product-collection.created",
    "product-collection.updated",
    "product-collection.deleted",
    "product-attributes.updated",
    "price-list.created",
    "price-list.updated",
    "price-list.deleted",
    "price-list.prices_added",
    "price-list.prices_updated",
    "price-list.prices_removed",
    "inventory-item.updated",
    "inventory-level.created",
    "inventory-level.updated",
    "inventory-level.deleted",
    "region.created",
    "region.updated",
    "region.deleted",
  ],
  context: { subscriberId: "revalidate-storefront" },
};
