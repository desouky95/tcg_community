import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import type { OrderDetailDTO } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, MathBN, Modules } from "@medusajs/framework/utils";
import { getOrderDetailWorkflow } from "@medusajs/medusa/core-flows";
import { sendOrderEmailWorkflow } from "../workflows/order-email";

const phases = {
  "order.placed": "placed",
  "order.fulfillment_created": "fulfilled",
  "shipment.created": "shipped",
  "delivery.created": "delivered",
} as const;

type OrderEvent = { id?: string; order_id?: string; no_notification?: boolean };
type Phase = (typeof phases)[keyof typeof phases];

function reachedPhase(order: OrderDetailDTO, phase: Exclude<Phase, "placed">) {
  const active = order.fulfillments.filter((fulfillment) => !fulfillment.canceled_at);
  if (!active.length || order.items?.some((item) =>
    item.requires_shipping && item.detail && MathBN.lt(item.detail.raw_fulfilled_quantity, item.raw_quantity),
  )) return false;

  switch (phase) {
    case "fulfilled": return active.every((entry) => entry.packed_at || entry.shipped_at || entry.delivered_at);
    case "shipped": return active.every((entry) => entry.shipped_at || entry.delivered_at);
    case "delivered": return active.every((entry) => entry.delivered_at);
  }
}

function trackingLink(order: OrderDetailDTO) {
  const active = order.fulfillments.filter((fulfillment) => !fulfillment.canceled_at);
  if (active.length !== 1) return undefined;
  return active[0]?.labels?.map(({ tracking_url }) => tracking_url).find((url) => {
    if (!url) return false;
    const parsed = URL.parse(url);
    return parsed?.protocol === "https:" && !parsed.username && !parsed.password;
  }) || undefined;
}

export default async function orderEmail({ event, container }: SubscriberArgs<OrderEvent>) {
  if (!process.env.BACKEND_RESEND_API_KEY || !process.env.BACKEND_ORDER_EMAIL_FROM || event.data.no_notification) return;
  const phase = phases[event.name as keyof typeof phases];
  if (!phase) return;
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  let orderId = phase === "placed" ? event.data.id : event.data.order_id;
  if (!orderId && event.data.id) {
    const { data: [link] } = await query.graph({
      entity: "order_fulfillment",
      fields: ["order_id"],
      filters: { fulfillment_id: event.data.id },
    });
    orderId = link?.order_id;
  }
  if (!orderId) return;

  const { result: order } = await getOrderDetailWorkflow(container).run({
    input: {
      order_id: orderId,
      fields: ["email", "customer_id", "display_id", "custom_display_id", "metadata", "created_at",
        "currency_code", "subtotal", "shipping_total", "tax_total", "discount_total", "total",
        "items.*", "items.detail.*", "fulfillments.labels.*"],
    },
  });
  const to = order.email;
  if (!to || (phase !== "placed" && (order.status === "canceled" || !reachedPhase(order, phase)))) return;

  const customer = order.customer_id ? (await query.graph({
    entity: "customer",
    fields: ["has_account", "metadata"],
    filters: { id: order.customer_id },
  })).data[0] : undefined;
  const account = customer?.has_account && typeof customer.metadata?.next_pull_user_id === "string";
  const locale = account && (order.metadata?.next_pull_order_locale ?? customer.metadata?.next_pull_order_locale) === "ar" ? "ar" : "en";
  const orderNumber = order.custom_display_id || String(order.display_id ?? order.id);
  const { defaultStorefrontUrl, renderOrderConfirmation, renderOrderUpdate } = await import("@tcg/emails");
  const storefrontUrl = process.env.BACKEND_STOREFRONT_URL || defaultStorefrontUrl;
  const orderUrl = account ? new URL(`/account/orders/${encodeURIComponent(order.id)}`, storefrontUrl).href : undefined;
  const content = phase === "placed" ? await renderOrderConfirmation({
    locale, orderNumber, orderUrl, storefrontUrl,
    placedAt: new Date(order.created_at),
    currency: order.currency_code,
    items: (order.items ?? []).map((item) => ({
      name: item.title,
      quantity: item.quantity,
      total: Number(item.total),
    })),
    subtotal: Number(order.subtotal),
    shipping: Number(order.shipping_total),
    tax: Number(order.tax_total),
    discount: Number(order.discount_total),
    total: Number(order.total),
  }) : await renderOrderUpdate(phase === "shipped"
    ? { locale, orderNumber, orderUrl, storefrontUrl, phase, trackingUrl: trackingLink(order) }
    : { locale, orderNumber, orderUrl, storefrontUrl, phase });

  const idempotencyKey = `next-pull-order-email/${order.id}/${phase}`;
  await container.resolve(Modules.LOCKING).execute(idempotencyKey, () => sendOrderEmailWorkflow(container).run({
    input: [{
      to,
      channel: "email",
      template: `order-${phase}`,
      content,
      resource_id: order.id,
      resource_type: "order",
      trigger_type: event.name,
      idempotency_key: idempotencyKey,
      provider_data: { idempotencyKey },
    }],
  }));
}

export const config: SubscriberConfig = {
  event: Object.keys(phases),
  context: { subscriberId: "next-pull-order-email" },
};
