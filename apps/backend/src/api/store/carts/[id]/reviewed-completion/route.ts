import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Modules, ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { completeCartWorkflowId, refreshCartItemsWorkflow } from "@medusajs/medusa/core-flows";
import { checkoutReview } from "@tcg/api-contracts/checkout-review";
import { isStorefrontServer } from "../../../../checkout-authorization";

export async function POST(req: MedusaRequest<{ review?: string; provider_id?: string }>, res: MedusaResponse) {
  if (!isStorefrontServer(req)) return res.sendStatus(401);
  const customer = req.headers["x-next-pull-checkout-customer"];
  const { review, provider_id } = req.body ?? {};
  if (typeof customer !== "string" || typeof review !== "string" || typeof provider_id !== "string" || !provider_id)
    return res.status(400).json({ message: "Review checkout again." });
  // Line items keep the price they were added at; re-price now so a changed price fails the review check.
  try {
    await refreshCartItemsWorkflow(req.scope).run({ input: { cart_id: req.params.id, force_refresh: true } });
  } catch (error) {
    // A completed or locked cart (e.g. a repeated click): completion below returns its order or reports the conflict.
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).warn(`Re-pricing cart ${req.params.id} before completion failed: ${(error as Error).message}`);
  }
  // A new price also drops the payment session, which completion would report as an error; answer "changed" first.
  // Same totals relations as Medusa's completeCartFields, so both snapshots match.
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: [repriced] } = await query.graph({
    entity: "cart",
    fields: ["completed_at", "email", "currency_code", "total", "subtotal", "shipping_total", "tax_total", "discount_total", "shipping_address.*",
      "items.*", "items.tax_lines.*", "items.adjustments.*", "shipping_methods.*", "shipping_methods.tax_lines.*", "shipping_methods.adjustments.*"],
    filters: { id: req.params.id },
  });
  if (repriced && !repriced.completed_at && checkoutReview(repriced) !== review)
    return res.status(409).json({ message: "Your cart changed. Review checkout again." });
  const { result, transaction } = await req.scope.resolve(Modules.WORKFLOW_ENGINE).run(completeCartWorkflowId, {
    input: { id: req.params.id, reviewed: { customer, provider_id, review } },
  });
  if (!transaction.hasFinished()) return res.status(409).json({ message: "Cart completion in progress." });
  const { data: [order] } = await query.graph({
    entity: "order", fields: ["display_id", "customer_id", "payment_collections.payments.provider_id"], filters: { id: result.id },
  });
  if (!order || order.customer_id !== customer) return res.sendStatus(409);
  return res.json({
    display_id: order.display_id,
    provider_id: order.payment_collections?.[0]?.payments?.[0]?.provider_id ?? null,
  });
}
