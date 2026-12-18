import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { ExecArgs } from "@medusajs/framework/types";
import { createShippingOptionsWorkflow, updateShippingOptionsWorkflow } from "@medusajs/medusa/core-flows";

// Prod delivery methods for the Egypt region. shortcut: prices are placeholders, match prod by hand if they matter.
const OPTIONS = [
  { name: "Aramex standard", zone: "Egypt Cairo&Giza", amount: 140, renameFrom: "Aramex" },
  { name: "Uber Scooter by customer", zone: "Egypt Cairo&Giza", amount: 0 },
  { name: "Upper Egypt", zone: "Egypt Others", amount: 200 },
];
const PAYMENT_PROVIDERS = ["pp_cod_offline", "pp_instapay_offline"];

/**
 * Dev-only: Egypt checkout options matching prod (COD + InstaPay, three delivery methods).
 * Re-runnable: skips what already exists. `npx medusa exec ./src/scripts/seed-dev-checkout-options.ts`
 */
export default async function seedDevCheckoutOptions({ container }: ExecArgs) {
  if (process.env.NODE_ENV === "production") throw new Error("Checkout options seed is dev-only");
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);

  const { data: [region] } = await query.graph({
    entity: "region",
    fields: ["id", "payment_providers.id"],
    filters: { name: "Egypt" },
  });
  if (!region) throw new Error("No Egypt region: create it in the admin first");
  const missing = PAYMENT_PROVIDERS.filter((id) => !region.payment_providers?.some((provider) => provider?.id === id));
  if (missing.length) logger.warn(`Egypt region lacks ${missing.join(", ")}: enable them in Settings → Regions`);

  const { data: [profile] } = await query.graph({ entity: "shipping_profile", fields: ["id"], filters: { type: "default" } });
  const { data: [type] } = await query.graph({ entity: "shipping_option_type", fields: ["id"], filters: { code: "standard" } });
  const { data: zones } = await query.graph({ entity: "service_zone", fields: ["id", "name"] });
  const { data: existing } = await query.graph({ entity: "shipping_option", fields: ["id", "name"] });
  if (!profile) throw new Error("No default shipping profile");

  for (const option of OPTIONS) {
    if (existing.some(({ name }) => name === option.name)) continue;
    const old = option.renameFrom && existing.find(({ name }) => name === option.renameFrom);
    if (old) {
      await updateShippingOptionsWorkflow(container).run({ input: [{ id: old.id, name: option.name }] });
      logger.info(`Renamed ${option.renameFrom} → ${option.name}`);
      continue;
    }
    const zone = zones.find(({ name }) => name === option.zone);
    if (!zone) throw new Error(`No service zone "${option.zone}"`);
    await createShippingOptionsWorkflow(container).run({
      input: [{
        name: option.name,
        service_zone_id: zone.id,
        shipping_profile_id: profile.id,
        provider_id: "manual_manual",
        price_type: "flat",
        data: { id: "manual-fulfillment" },
        ...(type ? { type_id: type.id } : { type: { label: "Standard", code: "standard" } }),
        prices: [{ currency_code: "egp", amount: option.amount }, { region_id: region.id, amount: option.amount }],
        rules: [
          { attribute: "enabled_in_store", operator: "eq", value: "true" },
          { attribute: "is_return", operator: "eq", value: "false" },
        ],
      }],
    });
    logger.info(`Created ${option.name}`);
  }
}
