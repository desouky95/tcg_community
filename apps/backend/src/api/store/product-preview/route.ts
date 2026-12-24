import type { MedusaStoreRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, getTotalVariantAvailability, MedusaError, QueryContext } from "@medusajs/framework/utils";
import { productAttributeFields } from "../../../lib/product-attribute-fields";
import { verifyProductPreviewToken } from "../../../lib/product-preview-token";

/** Product of any status for a valid admin preview token, shaped like `GET /store/products`. */
export async function GET(req: MedusaStoreRequest, res: MedusaResponse) {
  const { jwtSecret } = req.scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE).projectConfig.http;
  const productId = typeof jwtSecret === "string" && jwtSecret ? verifyProductPreviewToken(jwtSecret, req.query.token) : undefined;
  if (!productId) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Preview not found");

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const regionId = typeof req.query.region_id === "string" ? req.query.region_id : undefined;
  const { data: [region] } = regionId
    ? await query.graph({ entity: "region", fields: ["id", "currency_code"], filters: { id: regionId } })
    : { data: [] };
  const { data: [product] } = await query.graph({
    entity: "product",
    fields: [
      "*", "*categories", "*type", "*images", "*options", "*variants", "*variants.options",
      ...productAttributeFields,
      ...(region ? ["variants.calculated_price.*"] : []),
    ],
    filters: { id: productId },
    ...(region && {
      context: { variants: { calculated_price: QueryContext({ region_id: region.id, currency_code: region.currency_code }) } },
    }),
  });
  if (!product) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Preview not found");

  const variants = product.variants ?? [];
  const availability = await getTotalVariantAvailability(
    // Same Query at runtime; the framework utils compile against an older @medusajs/types copy.
    query as Parameters<typeof getTotalVariantAvailability>[0],
    { variant_ids: variants.map((variant) => variant.id) });
  for (const variant of variants) {
    if (variant.manage_inventory) Object.assign(variant, { inventory_quantity: availability[variant.id]?.availability ?? 0 });
  }
  res.json({ product });
}
