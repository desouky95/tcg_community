import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import {
  enabledRegionPaymentProviders,
  isEgyptEgpRegion,
  isValidPaymentSettings,
  paymentRegionFields,
  readPaymentSettings,
} from "./offline-payment-settings";

const MANUAL = "pp_system_default";
const INSTAPAY = "pp_instapay_offline";
const COD = "pp_cod_offline";

export function blockedPaymentProviders(metadata?: Record<string, unknown> | null): string[] {
  const value = metadata?.blocked_payment_providers;
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

/** Promotion metadata rule: the only payment providers a code allows; empty = all. */
function promotionPaymentProviders(metadata?: Record<string, unknown> | null): string[] {
  const value = metadata?.allowed_payment_providers;
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

/** Region metadata rule: shipping option id → the only payment providers it allows. */
export function shippingPaymentProviders(metadata?: Record<string, unknown> | null): Record<string, string[]> {
  const value = metadata?.shipping_payment_providers;
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).flatMap(([optionId, ids]) =>
    Array.isArray(ids) && ids.length ? [[optionId, ids.filter((id): id is string => typeof id === "string")]] : []));
}

export async function getCartPaymentOptions(cartId: string, container: MedusaContainer) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: [cart] } = await query.graph({
    entity: "cart",
    fields: [
      "id", "currency_code", "shipping_address.country_code", "items.product_id",
      "shipping_methods.shipping_option_id", "shipping_methods.name",
      "promotions.code", "promotions.metadata",
      ...paymentRegionFields.map((field) => `region.${field}`),
    ],
    filters: { id: cartId },
  });
  if (!cart) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Cart not found.");

  const region = cart.region;
  if (!region) return { payment_providers: [], instapay: null, shipping_rule: null, promotion_rule: null, shipping_rules: {} };

  const egyptEgp =
    cart.currency_code === "egp" &&
    cart.shipping_address?.country_code?.toLowerCase() === "eg";
  const instapayEligible = egyptEgp && isEgyptEgpRegion(region) && isValidPaymentSettings(region);
  const providers = enabledRegionPaymentProviders(region).filter(({ id }) =>
    id === MANUAL || (id === COD && egyptEgp) || (id === INSTAPAY && instapayEligible),
  );
  if (!providers.length) return { payment_providers: [], instapay: null, shipping_rule: null, promotion_rule: null, shipping_rules: {} };

  const productIds = [...new Set(cart.items?.flatMap((item) => item?.product_id ? [item.product_id] : []))];
  const { data: products } = productIds.length ? await query.graph({
    entity: "product",
    fields: ["id", "metadata"],
    filters: { id: productIds },
  }) : { data: [] };
  const blocked = new Set(products.flatMap(({ metadata }) => blockedPaymentProviders(metadata)));
  const fallback = region.metadata?.fallback_payment_provider;
  const rules = shippingPaymentProviders(region.metadata);
  const ruled = (cart.shipping_methods ?? []).filter((method) => method?.shipping_option_id && rules[method.shipping_option_id]);
  const promoRules = (cart.promotions ?? []).flatMap((promotion) => {
    const ids = promotionPaymentProviders(promotion?.metadata);
    return ids.length ? [{ code: promotion!.code ?? "", ids }] : [];
  });
  // Promo rules are exact like delivery rules: the region fallback does not bypass them.
  const unblocked = providers.filter(({ id }) =>
    (id === fallback || !blocked.has(id)) && promoRules.every((rule) => rule.ids.includes(id)));
  // Delivery rules are exact: the region fallback does not bypass them.
  const payment_providers = unblocked
    .filter(({ id }) => ruled.every((method) => rules[method!.shipping_option_id!].includes(id)))
    .sort((left, right) => Number(right.id === MANUAL) - Number(left.id === MANUAL));
  const { instapay_url, whatsapp_number } = readPaymentSettings(region);
  return {
    payment_providers,
    instapay: payment_providers.some(({ id }) => id === INSTAPAY) ? { instapay_url, whatsapp_number } : null,
    shipping_rule: ruled.length ? { shipping_option: ruled.map((method) => method!.name).join(", ") } : null,
    promotion_rule: promoRules.length ? { code: promoRules.map((rule) => rule.code).join(", ") } : null,
    // Per limited delivery method: providers this cart could use with it (empty = method unusable for these items).
    shipping_rules: Object.fromEntries(Object.entries(rules).map(([optionId, ids]) =>
      [optionId, unblocked.flatMap(({ id }) => ids.includes(id) ? [id] : [])])),
  };
}

export function assertCartPaymentProviders(
  allowed: Awaited<ReturnType<typeof getCartPaymentOptions>>["payment_providers"],
  providerIds: string[],
) {
  if (!allowed.length) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "No payment method is available for these items");
  }
  if (providerIds.some((id) => !allowed.some((provider) => provider.id === id))) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "The selected payment method is no longer available for these items. Choose another payment method.",
    );
  }
}
