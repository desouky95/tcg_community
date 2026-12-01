import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product_attribute",
    fields: ["id", "handle", "label", "values.id", "values.value"],
    filters: { id: req.params.id },
  });
  if (!data[0]) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product attribute not found");
  res.json({ product_attribute: data[0] });
}
