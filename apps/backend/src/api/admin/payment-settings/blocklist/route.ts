import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils";
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows";
import { blockedPaymentProviders } from "../../../../lib/cart-payment-providers";
import { enabledRegionPaymentProviders } from "../../../../lib/offline-payment-settings";
import type { UpdatePaymentBlocklist } from "../validators";

export async function POST(req: AuthenticatedMedusaRequest<UpdatePaymentBlocklist>, res: MedusaResponse) {
  const { region_id, product_id, provider_id, blocked } = req.validatedBody;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: [region] } = await query.graph({
    entity: "region",
    fields: ["id", "payment_providers.id", "payment_providers.is_enabled"],
    filters: { id: region_id },
  });
  if (!region) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Region not found.");
  if (!enabledRegionPaymentProviders(region).some(({ id }) => id === provider_id)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Choose a payment provider enabled in this region.");
  }

  await req.scope.resolve(Modules.LOCKING).execute(`product-payment-blocklist:${product_id}`, async () => {
    const { data: [product] } = await query.graph({
      entity: "product",
      fields: ["id", "metadata"],
      filters: { id: product_id },
    });
    if (!product) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Product not found.");

    const providers = new Set(blockedPaymentProviders(product.metadata));
    if (blocked === providers.has(provider_id)) return;
    if (blocked) providers.add(provider_id);
    else providers.delete(provider_id);
    await updateProductsWorkflow(req.scope).run({
      input: {
        selector: { id: product.id },
        update: { metadata: { ...product.metadata, blocked_payment_providers: [...providers] } },
      },
    });
  });

  res.json({ product_id, provider_id, blocked });
}
