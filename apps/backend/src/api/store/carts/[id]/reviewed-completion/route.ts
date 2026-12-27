import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Modules, ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { completeCartWorkflowId, refreshCartItemsWorkflow } from "@medusajs/medusa/core-flows";
import { checkoutReview } from "@tcg/api-contracts/checkout-review";
import { isOrderPlaced } from "../../../../../lib/order-placed";
import { isStorefrontServer } from "../../../../checkout-authorization";

async function findOrder(req: MedusaRequest, id: string) {
  const { data: [order] } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "order", fields: ["display_id", "customer_id", "total", "payment_collections.payments.provider_id"], filters: { id },
  });
  return order && {
    placed: isOrderPlaced(order),
    customer_id: order.customer_id,
    display_id: order.display_id,
    provider_id: order.payment_collections?.[0]?.payments?.[0]?.provider_id ?? null,
  };
}

/** Medusa names only the inventory item; tell the shopper which cart line to change. */
async function namedStockError(req: MedusaRequest, error: unknown) {
  const inventoryItemId = /^(?:Not enough stock available for item|Item) (iitem_\w+)/.exec((error as Error)?.message ?? "")?.[1];
  if (!inventoryItemId) return error;
  const { data: [cart] } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "cart",
    fields: ["items.product_title", "items.variant_title", "items.variant.inventory_items.inventory_item_id"],
    filters: { id: req.params.id },
  });
  const item = cart?.items?.find((line) =>
    line?.variant?.inventory_items?.some((entry) => entry?.inventory_item_id === inventoryItemId));
  const name = [item?.product_title, item?.variant_title].filter(Boolean).join(" – ") || "An item in your cart";
  return new MedusaError(MedusaError.Types.NOT_ALLOWED, `${name} is no longer available in the quantity you chose. Update your cart and try again.`);
}

/** Read-only: lets the storefront check whether a completion with a lost or failed response placed the order. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  if (!isStorefrontServer(req)) return res.sendStatus(401);
  const { data: [link] } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "order_cart", fields: ["order_id"], filters: { cart_id: req.params.id },
  });
  const order = link && await findOrder(req, link.order_id);
  if (!order) return res.json({ order: null });
  const { customer_id, placed, ...summary } = order;
  if (customer_id !== req.headers["x-next-pull-checkout-customer"]) return res.sendStatus(409);
  if (!placed) return res.json({ order: null });
  return res.json({ order: summary });
}

export async function POST(req: MedusaRequest<{ review?: string; provider_id?: string }>, res: MedusaResponse) {
  if (!isStorefrontServer(req)) return res.sendStatus(401);
  const customer = req.headers["x-next-pull-checkout-customer"];
  const { review, provider_id } = req.body ?? {};
  if (typeof customer !== "string" || typeof review !== "string" || typeof provider_id !== "string" || !provider_id)
    return res.status(400).json({ message: "Review checkout again." });
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER);
  // Line items keep the price they were added at; re-price now so a changed price fails the review check.
  try {
    await refreshCartItemsWorkflow(req.scope).run({ input: { cart_id: req.params.id, force_refresh: true } });
  } catch (error) {
    // A completed or locked cart (e.g. a repeated click): completion below returns its order or reports the conflict.
    logger.warn(`Re-pricing cart ${req.params.id} before completion failed: ${(error as Error).message}`);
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
  if (repriced && !repriced.completed_at && checkoutReview(repriced) !== review) {
    logger.warn(`Order not placed for cart ${req.params.id}: the cart changed after the shopper reviewed it`);
    return res.status(409).json({ message: "Your cart changed. Review checkout again." });
  }
  const { result, transaction } = await req.scope.resolve(Modules.WORKFLOW_ENGINE).run(completeCartWorkflowId, {
    input: { id: req.params.id, reviewed: { customer, provider_id, review } },
  }).catch(async (error: unknown) => {
    // Log the original reason here: Medusa's error handler omits the cart and hides conflict and unknown messages from the response.
    const { type, name, message } = error as Error & { type?: string };
    logger.error(`Order not placed for cart ${req.params.id} (customer ${customer}, payment ${provider_id}): [${type ?? name}] ${message}`, error as Error);
    throw await namedStockError(req, error);
  });
  if (!transaction.hasFinished()) {
    logger.warn(`Completion of cart ${req.params.id} is still in progress`);
    return res.status(409).json({ message: "Cart completion in progress." });
  }
  const order = await findOrder(req, result.id);
  if (!order || order.customer_id !== customer) {
    logger.error(`Cart ${req.params.id} completed as order ${result.id}, but the order ${order ? `belongs to customer ${order.customer_id}, not ${customer}` : "could not be read"}`);
    return res.sendStatus(409);
  }
  // A repeated click on a cart whose rejected order was never undone returns that order.
  if (!order.placed) {
    logger.error(`Order ${result.id} for cart ${req.params.id} has no payment: its completion was rejected but not undone. Cancel it in Admin.`);
    return res.sendStatus(409);
  }
  return res.json({ display_id: order.display_id, provider_id: order.provider_id });
}
