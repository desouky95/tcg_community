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

export async function getCartPaymentOptions(cartId: string, container: MedusaContainer) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: [cart] } = await query.graph({
    entity: "cart",
    fields: [
      "id", "currency_code", "shipping_address.country_code", "items.product_id",
      ...paymentRegionFields.map((field) => `region.${field}`),
    ],
    filters: { id: cartId },
  });
  if (!cart) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Cart not found.");

  const region = cart.region;
  if (!region) return { payment_providers: [], instapay: null };

  const egyptEgp =
    cart.currency_code === "egp" &&
    cart.shipping_address?.country_code?.toLowerCase() === "eg";
  const instapayEligible = egyptEgp && isEgyptEgpRegion(region) && isValidPaymentSettings(region);
  const providers = enabledRegionPaymentProviders(region).filter(({ id }) =>
    id === MANUAL || (id === COD && egyptEgp) || (id === INSTAPAY && instapayEligible),
  );
  if (!providers.length) return { payment_providers: [], instapay: null };

  const productIds = [...new Set(cart.items?.flatMap((item) => item?.product_id ? [item.product_id] : []))];
  const { data: products } = productIds.length ? await query.graph({
    entity: "product",
    fields: ["id", "metadata"],
    filters: { id: productIds },
  }) : { data: [] };
  const blocked = new Set(products.flatMap(({ metadata }) => blockedPaymentProviders(metadata)));
  const fallback = region.metadata?.fallback_payment_provider;
  const payment_providers = providers
    .filter(({ id }) => id === fallback || !blocked.has(id))
    .sort((left, right) => Number(right.id === MANUAL) - Number(left.id === MANUAL));
  const { instapay_url, whatsapp_number } = readPaymentSettings(region);
  return {
    payment_providers,
    instapay: payment_providers.some(({ id }) => id === INSTAPAY) ? { instapay_url, whatsapp_number } : null,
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
