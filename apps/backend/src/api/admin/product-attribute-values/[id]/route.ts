import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import {
  deleteProductAttributeValueWorkflow,
  updateProductAttributeValueWorkflow,
} from "../../../../workflows/product-attribute-values";
import type { PostProductAttributeValueBody } from "../../product-attributes/validators";

export async function POST(req: AuthenticatedMedusaRequest<PostProductAttributeValueBody>, res: MedusaResponse) {
  const { result } = await updateProductAttributeValueWorkflow(req.scope).run({
    input: { id: req.params.id, value: req.validatedBody.value },
  });
  res.json({ product_attribute_value: result });
}

export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await deleteProductAttributeValueWorkflow(req.scope).run({ input: { id: req.params.id } });
  res.json({ id: req.params.id, object: "product_attribute_value", deleted: true });
}
