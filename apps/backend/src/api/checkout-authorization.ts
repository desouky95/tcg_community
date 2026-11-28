import { timingSafeEqual } from "node:crypto";
import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Modules } from "@medusajs/framework/utils";

export async function authorizeCheckout(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
) {
  const key = process.env.BACKEND_MEDUSA_CHECKOUT_KEY;
  const actual = Buffer.from(req.headers.authorization ?? "");
  const expected = Buffer.from(`Bearer ${key}`);
  if (!key || actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return res.status(401).json({ message: "Checkout authorization required." });

  const cart = await req.scope.resolve(Modules.CART).retrieveCart(req.params.id, {
    select: ["id", "customer_id"],
  });
  if (!cart.customer_id || cart.customer_id !== req.headers["x-next-pull-checkout-customer"])
    return res.status(409).json({ message: "The cart customer changed. Review checkout again." });

  next();
}
