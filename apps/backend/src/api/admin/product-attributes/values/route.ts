import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";

import { createProductAttributeValuesWorkflow } from "../../../../workflows/product-attribute-values";
import type { PostProductAttributeValuesBody } from "../validators";

export async function POST(req: AuthenticatedMedusaRequest<PostProductAttributeValuesBody>, res: MedusaResponse) {
  const { result } = await createProductAttributeValuesWorkflow(req.scope).run({ input: { values: req.validatedBody.values } });
  res.json(result);
}
