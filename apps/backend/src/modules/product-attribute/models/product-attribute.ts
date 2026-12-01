import { model } from "@medusajs/framework/utils";

import ProductAttributeValue from "./product-attribute-value";

const ProductAttribute = model
  .define("product_attribute", {
    id: model.id({ prefix: "pattr" }).primaryKey(),
    // Stable key used in the search index, e.g. `team:Liverpool`.
    handle: model.text().unique(),
    label: model.text(),
    rank: model.number().default(0),
    values: model.hasMany(() => ProductAttributeValue, { mappedBy: "attribute" }),
  })
  .cascades({ delete: ["values"] });

export default ProductAttribute;
