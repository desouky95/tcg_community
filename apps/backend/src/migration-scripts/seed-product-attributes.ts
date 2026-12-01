import type { ExecArgs } from "@medusajs/framework/types";

import { PRODUCT_ATTRIBUTE_MODULE } from "../modules/product-attribute";
import type ProductAttributeModuleService from "../modules/product-attribute/service";

// Category, collection and product type are native Medusa fields, not attributes.
const ATTRIBUTES = [
  { handle: "manufacturer", label: "Manufacturer" },
  { handle: "competition", label: "Competition" },
  { handle: "season", label: "Season" },
  { handle: "format", label: "Format" },
  { handle: "player", label: "Player" },
  { handle: "team", label: "Team" },
  { handle: "condition", label: "Condition" },
];

export default async function seedProductAttributes({ container }: ExecArgs) {
  const service = container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE);
  const existing = await service.listProductAttributes({
    handle: ATTRIBUTES.map((attribute) => attribute.handle),
  });
  const missing = ATTRIBUTES.map((attribute, rank) => ({ ...attribute, rank })).filter(
    (attribute) => !existing.some((row) => row.handle === attribute.handle),
  );
  if (missing.length) {
    await service.createProductAttributes(missing);
  }
}
