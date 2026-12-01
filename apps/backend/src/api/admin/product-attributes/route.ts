import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

// shortcut: returns every value of every attribute, paginate values when a list (e.g. players) gets into the thousands.
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product_attribute",
    fields: ["id", "handle", "label", "rank", "values.id", "values.value"],
    pagination: { order: { rank: "ASC" } },
  });
  res.json({ product_attributes: data });
}
