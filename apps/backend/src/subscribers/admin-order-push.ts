import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { getOrderDetailWorkflow } from "@medusajs/medusa/core-flows";

import { ADMIN_PUSH_MODULE } from "../modules/admin-push";
import type AdminPushModuleService from "../modules/admin-push/service";
import { deleteAdminPushDevicesWorkflow, sendAdminPushWorkflow } from "../workflows/admin-push";

const DEAD_TOKEN = /messaging\/(registration-token-not-registered|invalid-registration-token)/;

export default async function adminOrderPush({ event, container }: SubscriberArgs<{ id: string }>) {
  if (!process.env.BACKEND_FCM_SERVICE_ACCOUNT) return;
  const devices = await container.resolve<AdminPushModuleService>(ADMIN_PUSH_MODULE)
    .listAdminPushDevices({}, { select: ["id", "user_id", "token"] });
  if (!devices.length) return;

  // Devices of deleted admins stop receiving customer data.
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: users } = await query.graph({
    entity: "user",
    fields: ["id"],
    filters: { id: [...new Set(devices.map(({ user_id }) => user_id))] },
  });
  const activeUsers = new Set(users.map(({ id }) => id));
  const recipients = devices.filter(({ user_id }) => activeUsers.has(user_id));
  if (!recipients.length) return;

  const { result: order } = await getOrderDetailWorkflow(container).run({
    input: {
      order_id: event.data.id,
      fields: ["display_id", "custom_display_id", "currency_code", "total", "items.quantity",
        "shipping_address.first_name", "shipping_address.last_name"],
    },
  });
  const orderNumber = order.custom_display_id || String(order.display_id ?? order.id);
  const name = [order.shipping_address?.first_name, order.shipping_address?.last_name].filter(Boolean).join(" ");
  const itemCount = (order.items ?? []).reduce((sum, item) => sum + Number(item.quantity), 0);
  const total = new Intl.NumberFormat("en", { style: "currency", currency: order.currency_code.toUpperCase() })
    .format(Number(order.total));
  const data = {
    title: `New order #${orderNumber}`,
    body: [name, `${itemCount} ${itemCount === 1 ? "item" : "items"}`, total].filter(Boolean).join(" · "),
    url: `/app/orders/${encodeURIComponent(order.id)}`,
  };

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const locking = container.resolve(Modules.LOCKING);
  const dead: string[] = [];
  await Promise.all(recipients.map(async (device) => {
    const idempotencyKey = `next-pull-admin-order-push/${order.id}/${device.id}`;
    try {
      await locking.execute(idempotencyKey, () => sendAdminPushWorkflow(container).run({
        input: [{
          to: device.token,
          channel: "push",
          template: "admin-order-placed",
          data,
          resource_id: order.id,
          resource_type: "order",
          trigger_type: event.name,
          idempotency_key: idempotencyKey,
        }],
      }));
    } catch (error) {
      if (DEAD_TOKEN.test(String((error as Error)?.message))) dead.push(device.id);
      else logger.warn(`Admin order push failed for device ${device.id}: ${(error as Error)?.message}`);
    }
  }));
  if (dead.length) await deleteAdminPushDevicesWorkflow(container).run({ input: { id: dead } });
}

export const config: SubscriberConfig = {
  event: "order.placed",
  context: { subscriberId: "next-pull-admin-order-push" },
};
