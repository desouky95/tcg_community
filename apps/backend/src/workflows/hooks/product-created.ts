import type { MedusaContainer, RemoteQueryFunction } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { createInventoryLevelsWorkflow, createProductsWorkflow } from "@medusajs/medusa/core-flows";

import { ProductCreateExtrasSchema } from "../../api/admin/products/validators";
import { setProductAttributesWorkflow } from "../set-product-attributes";

type CreatedProduct = {
  variants?: ({
    manage_inventory?: boolean | null;
    inventory_items?: ({
      inventory_item_id: string;
      inventory?: { location_levels?: ({ location_id: string } | null)[] | null } | null;
    } | null)[] | null;
  } | null)[] | null;
};

/** Stocks every inventory item of the products' tracked variants that has no level at the location yet (shared kits keep theirs). */
async function setOpeningStock(container: MedusaContainer, productIds: string[], location_id: string, quantity: number) {
  const query = container.resolve<RemoteQueryFunction>(ContainerRegistrationKeys.QUERY);
  const { data: locations } = await query.graph({ entity: "stock_location", fields: ["id"], filters: { id: location_id } });
  if (!locations.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Unknown stock location");

  const { data } = await query.graph({
    entity: "product",
    fields: [
      "variants.manage_inventory",
      "variants.inventory_items.inventory_item_id",
      "variants.inventory_items.inventory.location_levels.location_id",
    ],
    filters: { id: productIds },
  });
  const items = (data as CreatedProduct[])
    .flatMap((product) => product.variants ?? [])
    .flatMap((variant) => (variant?.manage_inventory ? variant.inventory_items ?? [] : []));
  const stocked = (item: (typeof items)[number]) =>
    item?.inventory?.location_levels?.some((level) => level?.location_id === location_id);
  const itemIds = new Set(items.flatMap((item) => (item && !stocked(item) ? [item.inventory_item_id] : [])));
  if (!itemIds.size) return;
  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: [...itemIds].map((inventory_item_id) => ({ inventory_item_id, location_id, stocked_quantity: quantity })),
    },
  });
}

// Applies the admin create form's opening stock and attributes; a failure here rolls the new product back.
createProductsWorkflow.hooks.productsCreated(async ({ products, additional_data }, { container }) => {
  const { stock, attributes } = ProductCreateExtrasSchema.parse(additional_data ?? {});
  if (stock && products.length) {
    await setOpeningStock(container, products.map((product) => product.id), stock.location_id, stock.quantity);
  }
  for (const product of attributes?.length ? products : []) {
    await setProductAttributesWorkflow(container).run({ input: { product_id: product.id, values: attributes! } });
  }
});
