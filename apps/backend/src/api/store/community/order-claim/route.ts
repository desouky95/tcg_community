import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { z } from "@medusajs/framework/zod";
import { timingSafeEqual } from "node:crypto";
import { guestCheckoutProofKey } from "../../../../lib/guest-checkout-proof";

const CLAIM_WINDOW_MS = 60 * 60 * 1000;

const inputSchema = z
  .object({
    cart_id: z.string().trim().min(1).max(255),
    email: z.string().trim().toLowerCase().email().max(254),
    customer_id: z.string().trim().min(1).max(255).optional(),
  })
  .strict();

function authorized(value: string | undefined) {
  const expected = process.env.BACKEND_NEXT_PULL_SERVICE_KEY;
  if (!expected || !value) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(value);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Private bridge for the Adonis identity service: reads a recent guest order placed from a cart,
 * and with customer_id moves only that order to the new account customer.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!authorized(req.headers["x-next-pull-service-key"] as string | undefined))
    return res.status(401).json({ message: "Unauthorized" });
  const parsed = inputSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid request" });
  const { cart_id: cartId, email, customer_id: accountId } = parsed.data;

  // fallow-ignore-next-line complexity -- checkout friction flow (docs/tasks/002-checkout-friction.md); split later.
  return req.scope.resolve(Modules.LOCKING).execute(`next-pull-order-claim:${cartId}`, async () => {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const { data: [cart] } = await query.graph({
      entity: "cart",
      filters: { id: cartId },
      fields: [
        "id",
        "metadata",
        "order.id",
        "order.email",
        "order.customer_id",
        "order.created_at",
        "order.shipping_address.first_name",
        "order.shipping_address.last_name",
        "order.shipping_address.phone",
        "order.shipping_address.province",
      ],
    });
    const order = cart?.order;
    if (!order?.customer_id || order.email?.toLowerCase() !== email || !cart.metadata?.[guestCheckoutProofKey])
      return res.status(404).json({ message: "Order unavailable" });

    const customers = req.scope.resolve(Modules.CUSTOMER);
    const owner = await customers.retrieveCustomer(order.customer_id);
    // A retry after a successful move is a no-op.
    if (owner.has_account)
      return owner.id === accountId
        ? res.json({ order: { id: order.id } })
        : res.status(409).json({ message: "Order already belongs to an account" });
    if (Date.now() - new Date(order.created_at).getTime() > CLAIM_WINDOW_MS)
      return res.status(404).json({ message: "Order unavailable" });

    if (!accountId) {
      const address = order.shipping_address;
      return res.json({
        order: {
          id: order.id,
          first_name: address?.first_name ?? "",
          last_name: address?.last_name ?? "",
          phone: address?.phone ?? "",
          province: address?.province ?? "",
        },
      });
    }

    const account = await customers.retrieveCustomer(accountId);
    if (!account.has_account || account.email?.toLowerCase() !== email)
      return res.status(409).json({ message: "Account does not match this order" });
    await req.scope.resolve(Modules.ORDER).updateOrders(order.id, { customer_id: account.id });
    return res.json({ order: { id: order.id } });
  });
}
