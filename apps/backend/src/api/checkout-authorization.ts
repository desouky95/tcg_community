import { timingSafeEqual } from "node:crypto";
import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Modules } from "@medusajs/framework/utils";

/** True when the request carries the storefront server's checkout credential. */
export function isStorefrontServer(req: MedusaRequest) {
  const key = process.env.BACKEND_MEDUSA_CHECKOUT_KEY;
  const actual = Buffer.from(req.headers.authorization ?? "");
  const expected = Buffer.from(`Bearer ${key}`);
  return !!key && actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function authorizeCheckout(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
) {
  if (!isStorefrontServer(req))
    return res.status(401).json({ message: "Checkout authorization required." });

  const cart = await req.scope.resolve(Modules.CART).retrieveCart(req.params.id, {
    relations: ["shipping_address", "items"],
  });
  if (!cart.customer_id || cart.customer_id !== req.headers["x-next-pull-checkout-customer"])
    return res.status(409).json({ message: "The cart customer changed. Review checkout again." });
  const hasDelivery = cart.shipping_address || cart.items?.some((item) => item.requires_shipping);
  if (!cart.completed_at && hasDelivery && !cart.shipping_address?.phone?.trim())
    return res.status(400).json({ message: "Enter a phone number in your delivery address." });

  next();
}
