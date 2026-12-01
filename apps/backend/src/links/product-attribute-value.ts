import { defineLink } from "@medusajs/framework/utils";
import ProductModule from "@medusajs/medusa/product";

import ProductAttributeModule from "../modules/product-attribute";

// Many-to-many: a product has many values, a value (e.g. a team) has many products.
export default defineLink(
  { linkable: ProductModule.linkable.product, isList: true },
  {
    linkable: ProductAttributeModule.linkable.productAttributeValue,
    isList: true,
  },
);
