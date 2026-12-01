import { model } from "@medusajs/framework/utils";

// fallow-ignore-next-line circular-dependency -- Medusa bidirectional relations require both models to import each other.
import ProductAttribute from "./product-attribute";

const ProductAttributeValue = model
  .define("product_attribute_value", {
    id: model.id({ prefix: "pattrval" }).primaryKey(),
    value: model.text(),
    attribute: model.belongsTo(() => ProductAttribute, { mappedBy: "values" }),
  })
  .indexes([
    { on: ["attribute_id", "value"], unique: true, where: "deleted_at IS NULL" },
  ]);

export default ProductAttributeValue;
