import type { ExecArgs } from "@medusajs/framework/types";

import { cardConditions } from "../modules/collection-sale/card-conditions";
import { PRODUCT_ATTRIBUTE_MODULE } from "../modules/product-attribute";
import type ProductAttributeModuleService from "../modules/product-attribute/service";
import { addMissingValues } from "./seed-navigation-attributes";
import seedProductAttributes from "./seed-product-attributes";

// A separate script because migration scripts that already ran never run again.
export default async function seedProductConditions({ container }: ExecArgs) {
  await seedProductAttributes({ container } as ExecArgs);
  const service = container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE);
  const [condition] = await service.listProductAttributes({ handle: "condition" }, { relations: ["values"] });
  await addMissingValues(service, condition, Object.values(cardConditions));
}
