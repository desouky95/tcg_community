import type { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { productAttributeFields } from "../../../../../lib/product-attribute-fields";

/** Attribute values of a published product. `GET /store/products` strips them: its field allow-list has no module links. */
export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: [product] } = await query.graph({
    entity: "product",
    fields: ["id", "sales_channels.id", ...productAttributeFields],
    filters: { id: req.params.id, status: "published" },
  });
  const channels = req.publishable_key_context.sales_channel_ids;
  if (!product?.sales_channels?.some((channel) => channel && channels.includes(channel.id))) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product not found");
  }
  res.json({ product_attribute_values: product.product_attribute_values ?? [] });
}
