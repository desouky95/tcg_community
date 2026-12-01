import { MedusaService } from "@medusajs/framework/utils";

import ProductAttribute from "./models/product-attribute";
import ProductAttributeValue from "./models/product-attribute-value";

class ProductAttributeModuleService extends MedusaService({
  ProductAttribute,
  ProductAttributeValue,
}) {}

export default ProductAttributeModuleService;
