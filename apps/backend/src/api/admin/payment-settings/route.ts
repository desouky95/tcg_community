import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { updateRegionsWorkflow } from "@medusajs/medusa/core-flows";
import {
  enabledRegionPaymentProviders,
  isEgyptEgpRegion,
  paymentRegionFields,
  readPaymentSettings,
  type PaymentRegion,
} from "../../../lib/offline-payment-settings";
import { shippingPaymentProviders } from "../../../lib/cart-payment-providers";
import type { UpdatePaymentSettings } from "./validators";

function adminPaymentSettings(region: PaymentRegion) {
  const providers = enabledRegionPaymentProviders(region).map(({ id }) => id);
  const fallback = region.metadata?.fallback_payment_provider;
  return {
    ...readPaymentSettings(region),
    egypt_egp: isEgyptEgpRegion(region),
    provider_ids: providers,
    fallback_payment_provider: typeof fallback === "string" && providers.includes(fallback) ? fallback : "",
    // Drop providers disabled since, so a re-save stays valid.
    shipping_payment_providers: Object.fromEntries(Object.entries(shippingPaymentProviders(region.metadata))
      .map(([optionId, ids]) => [optionId, ids.filter((id) => providers.includes(id))])),
  };
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({ entity: "region", fields: paymentRegionFields });
  return res.json({ regions: data.map(adminPaymentSettings) });
}

export async function POST(
  req: AuthenticatedMedusaRequest<UpdatePaymentSettings>,
  res: MedusaResponse,
) {
  const { region_id, instapay_url, whatsapp_number, fallback_payment_provider, shipping_payment_providers } = req.validatedBody;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: [region] } = await query.graph({
    entity: "region",
    fields: paymentRegionFields,
    filters: { id: region_id },
  });
  if (!region) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Region not found.");
  if (fallback_payment_provider && !adminPaymentSettings(region).provider_ids.includes(fallback_payment_provider)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Choose a fallback provider enabled in this region.");
  }
  if (shipping_payment_providers && Object.values(shipping_payment_providers).flat()
    .some((id) => !adminPaymentSettings(region).provider_ids.includes(id))) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Delivery rules can only use providers enabled in this region.");
  }

  const metadata = {
    ...region.metadata,
    ...(isEgyptEgpRegion(region) && { instapay_url, instapay_whatsapp_number: whatsapp_number }),
    ...(fallback_payment_provider !== undefined && { fallback_payment_provider: fallback_payment_provider || null }),
    ...(shipping_payment_providers && { shipping_payment_providers: shippingPaymentProviders({ shipping_payment_providers }) }),
  };
  await updateRegionsWorkflow(req.scope).run({
    input: { selector: { id: region.id }, update: { metadata } },
  });

  return res.json({ region: adminPaymentSettings({ ...region, metadata }) });
}
