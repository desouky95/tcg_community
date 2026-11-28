import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { Modules } from "@medusajs/framework/utils";
import { createCustomerAddressesWorkflow } from "@medusajs/medusa/core-flows";

function comparableAddressField(field: string, value: string | null | undefined) {
  const text = (value ?? "").trim();
  return field === "phone"
    ? text.replace(/[\s().-]/g, "")
    : text.replace(/\s+/g, " ").toLowerCase();
}

export default async function saveOrderAddress({ event, container }: SubscriberArgs<{ id: string }>) {
  const order = await container.resolve(Modules.ORDER).retrieveOrder(event.data.id, {
    relations: ["shipping_address"],
  });
  const shipping = order.shipping_address;
  const customerId = order.customer_id;
  if (!customerId || !shipping?.phone?.trim()) return;

  const customers = container.resolve(Modules.CUSTOMER);
  const customer = await customers.retrieveCustomer(customerId);
  if (!customer.has_account || typeof customer.metadata?.next_pull_user_id !== "string") return;

  const address = {
    first_name: shipping.first_name,
    last_name: shipping.last_name,
    address_1: shipping.address_1,
    address_2: shipping.address_2,
    city: shipping.city,
    province: shipping.province,
    postal_code: shipping.postal_code,
    country_code: shipping.country_code,
    phone: shipping.phone,
  };
  await container.resolve(Modules.LOCKING).execute(`next-pull-order-address/${customerId}`, async () => {
    const saved = await customers.listCustomerAddresses({ customer_id: customerId });
    const fields = Object.keys(address) as (keyof typeof address)[];
    if (saved.some((entry) => fields.every((field) =>
      comparableAddressField(field, entry[field]) === comparableAddressField(field, address[field]),
    ))) return;

    await createCustomerAddressesWorkflow(container).run({
      input: { addresses: [{ ...address, customer_id: customerId }] },
    });
  });
}

export const config: SubscriberConfig = {
  event: "order.placed",
  context: { subscriberId: "next-pull-order-address" },
};
