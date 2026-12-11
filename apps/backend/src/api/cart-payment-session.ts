import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { assertCartPaymentProviders, getCartPaymentOptions } from "../lib/cart-payment-providers";

export async function validateCartPaymentSession(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction,
) {
  const providerId = (req.body as { provider_id?: unknown } | undefined)?.provider_id;
  if (typeof providerId === "string") {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const { data: [collection] } = await query.graph({
      entity: "payment_collection",
      fields: ["cart.id", "cart.completed_at"],
      filters: { id: req.params.id },
    });
    if (collection?.cart && !collection.cart.completed_at) {
      const { payment_providers } = await getCartPaymentOptions(collection.cart.id, req.scope);
      assertCartPaymentProviders(payment_providers, [providerId]);
    }
  }
  next();
}
