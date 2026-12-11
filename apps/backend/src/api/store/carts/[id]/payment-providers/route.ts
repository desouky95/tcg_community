import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { getCartPaymentOptions } from "../../../../../lib/cart-payment-providers";

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const options = await getCartPaymentOptions(req.params.id, req.scope);
  res.setHeader("Cache-Control", "no-store");
  res.json(options);
}
