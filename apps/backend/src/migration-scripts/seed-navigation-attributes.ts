import type { ExecArgs } from "@medusajs/framework/types";

import { PRODUCT_ATTRIBUTE_MODULE } from "../modules/product-attribute";
import type ProductAttributeModuleService from "../modules/product-attribute/service";
import seedProductAttributes from "./seed-product-attributes";

// Attributes and fixed values the storefront navigation links to (`attr=<handle>:<value>`).
// Values must match the navigation URLs exactly. Player and team values stay free-form.
const ATTRIBUTES = [
  { handle: "manufacturer", label: "Manufacturer", values: ["Topps", "Panini", "Futera"] },
  {
    handle: "competition",
    label: "Competition",
    values: ["Premier League", "UEFA Club Competitions", "FIFA World Cup", "UEFA Euro", "La Liga", "Serie A", "Other"],
  },
  { handle: "franchise", label: "Franchise", values: ["Anime", "Marvel", "Disney", "Movies & TV"] },
  {
    handle: "trait",
    label: "Card Characteristics",
    values: ["Autograph", "Numbered", "Rookie", "Relic", "Limited Edition", "Parallel", "Graded"],
  },
  // Listed for the CMS filter picker; the search index sets it from the product type (`search/product.ts`).
  { handle: "release", label: "Release", values: ["Pre-order", "Coming Soon"] },
  { handle: "deal", label: "Deal", values: ["Sale", "Bundle", "Clearance"] },
];

/** Adds the missing values to an attribute. They match case-insensitively, like the admin import. */
export async function addMissingValues(
  service: ProductAttributeModuleService,
  attribute: { id: string; values?: { value: string }[] },
  values: string[],
) {
  const known = new Set((attribute.values ?? []).map((row) => row.value.toLocaleLowerCase()));
  const missing = values.filter((value) => !known.has(value.toLocaleLowerCase()));
  if (missing.length) {
    await service.createProductAttributeValues(missing.map((value) => ({ value, attribute_id: attribute.id })));
  }
}

export default async function seedNavigationAttributes({ container }: ExecArgs) {
  // Scripts run alphabetically, so create the base attributes first to keep their ranks.
  await seedProductAttributes({ container } as ExecArgs);
  const service = container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE);
  const existing = await service.listProductAttributes({}, { relations: ["values"] });
  let rank = Math.max(-1, ...existing.map((attribute) => attribute.rank)) + 1;

  for (const { handle, label, values } of ATTRIBUTES) {
    const attribute =
      existing.find((row) => row.handle === handle) ??
      (await service.createProductAttributes({ handle, label, rank: rank++ }));
    await addMissingValues(service, attribute, values);
  }
}
