import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

/** Attribute labels and order for storefront filters. Values and counts come from `/store/search` facets. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product_attribute",
    fields: ["handle", "label", "rank"],
    pagination: { order: { rank: "ASC" } },
  });
  res.json({ product_attributes: data });
}
