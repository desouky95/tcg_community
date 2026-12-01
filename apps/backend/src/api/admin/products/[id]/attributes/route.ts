import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";

import { setProductAttributesWorkflow } from "../../../../../workflows/set-product-attributes";
import type { PostProductAttributesBody } from "./validators";

type ProductAttributeValueRow = { id: string; value: string; attribute_id: string };

async function productAttributeValues(req: AuthenticatedMedusaRequest, productId: string) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product",
    fields: ["id", "product_attribute_values.id", "product_attribute_values.value", "product_attribute_values.attribute_id"],
    filters: { id: productId },
  });
  const product = data[0] as { product_attribute_values?: (ProductAttributeValueRow | null)[] | null } | undefined;
  if (!product) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product not found");
  return (product.product_attribute_values ?? []).filter((row): row is ProductAttributeValueRow => Boolean(row));
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json({ product_attribute_values: await productAttributeValues(req, req.params.id) });
}

export async function POST(req: AuthenticatedMedusaRequest<PostProductAttributesBody>, res: MedusaResponse) {
  await setProductAttributesWorkflow(req.scope).run({
    input: { product_id: req.params.id, values: req.validatedBody.values },
  });
  res.json({ product_attribute_values: await productAttributeValues(req, req.params.id) });
}
