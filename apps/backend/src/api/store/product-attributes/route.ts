import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

/**
 * Attribute labels and order for storefront filters. Counts come from `/store/search` facets.
 * `?values=true` adds every lookup value, for storefront filters (count 0 when unmatched) and the CMS navigation filter picker.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product_attribute",
    fields: req.query.values === "true" ? ["handle", "label", "rank", "values.value"] : ["handle", "label", "rank"],
    pagination: { order: { rank: "ASC" } },
  });
  res.json({ product_attributes: data });
}
