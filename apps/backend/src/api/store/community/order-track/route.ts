import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { z } from "@medusajs/framework/zod";
import { getOrderDetailWorkflow } from "@medusajs/medusa/core-flows";
import { timingSafeEqual } from "node:crypto";
import { hasOrderTrackToken, orderTrackToken } from "../../../../lib/order-track-token";
import { serializeOrderDetails } from "../account/route";

const inputSchema = z.discriminatedUnion("operation", [
  z
    .object({
      operation: z.literal("lookup"),
      order_number: z.string().trim().min(1).max(64),
      email: z.string().trim().toLowerCase().email().max(254).optional(),
      phone_digits: z.string().regex(/^\d{10}$/).optional(),
    })
    .strict()
    .refine(({ email, phone_digits }) => Boolean(email) !== Boolean(phone_digits)),
  z
    .object({
      operation: z.literal("view"),
      order_id: z.string().trim().min(1).max(255),
      token: z.string(),
    })
    .strict(),
]);

function authorized(value: string | undefined) {
  const expected = process.env.BACKEND_NEXT_PULL_SERVICE_KEY;
  if (!expected || !value) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(value);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Private bridge for Adonis order tracking. lookup matches an order number to its email or
 * phone and returns a signed token; view reads the order for that token, without contact details.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!authorized(req.headers["x-next-pull-service-key"] as string | undefined))
    return res.status(401).json({ message: "Unauthorized" });
  const parsed = inputSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid request" });
  const input = parsed.data;

  if (input.operation === "lookup") {
    const number = input.order_number.replace(/^#/, "");
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const { data } = await query.graph({
      entity: "order",
      filters: {
        is_draft_order: false,
        $or: [
          { custom_display_id: number },
          ...(/^\d{1,9}$/.test(number) ? [{ display_id: number }] : []),
        ],
      },
      fields: ["id", "email", "shipping_address.phone"],
    });
    const order = data.find((row) =>
      input.email
        ? row.email?.toLowerCase() === input.email
        : (row.shipping_address?.phone ?? "").replace(/\D/g, "").slice(-10) === input.phone_digits,
    );
    if (!order) return res.status(404).json({ message: "Not found" });
    return res.json({ order_id: order.id, token: orderTrackToken(order.id) });
  }

  if (!hasOrderTrackToken(input.order_id, input.token))
    return res.status(404).json({ message: "Not found" });
  const { result: order } = await getOrderDetailWorkflow(req.scope).run({
    input: {
      order_id: input.order_id,
      filters: { is_draft_order: false },
      fields: [
        "id",
        "display_id",
        "custom_display_id",
        "status",
        "created_at",
        "currency_code",
        "item_subtotal",
        "tax_total",
        "discount_total",
        "shipping_total",
        "total",
        "payment_status",
        "fulfillment_status",
        "items.*",
        "items.variant.*",
        "shipping_address.*",
        "shipping_methods.*",
      ],
    },
  });
  const details = serializeOrderDetails(order, 0);
  return res.json({
    order: {
      ...details,
      // The store-wide number from the order emails, not the per-customer count.
      customer_order_number: order.custom_display_id || order.display_id,
      // The token travels in a URL, so show the governorate only.
      shipping_address: details.shipping_address && {
        province: details.shipping_address.province,
        country_code: details.shipping_address.country_code,
      },
    },
  });
}
