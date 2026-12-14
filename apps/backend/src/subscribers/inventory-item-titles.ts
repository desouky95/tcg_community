import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { syncInventoryTitles } from "../lib/inventory-titles";

export default async function inventoryItemTitles({
  event,
  container,
}: SubscriberArgs<{ id: string } | { id: string }[]>) {
  const ids = (Array.isArray(event.data) ? event.data : [event.data]).map((item) => item?.id).filter(Boolean);
  let productIds = ids;
  if (event.name.startsWith("product-variant.")) {
    const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
      entity: "product_variant",
      fields: ["product_id"],
      filters: { id: ids },
    });
    productIds = [...new Set(data.map((variant) => variant.product_id).filter(Boolean) as string[])];
  }
  await syncInventoryTitles(container, productIds);
}

export const config: SubscriberConfig = {
  event: ["product.created", "product.updated", "product-variant.created", "product-variant.updated"],
  context: { subscriberId: "inventory-item-titles" },
};
