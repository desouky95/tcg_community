export type PaymentRegion = {
  id: string;
  name: string;
  currency_code: string;
  countries?: ({ iso_2?: string | null } | null)[] | null;
  metadata?: Record<string, unknown> | null;
  payment_providers?: (PaymentProvider | null)[] | null;
};

type PaymentProvider = { id: string; is_enabled: boolean };

export function enabledRegionPaymentProviders(region: Pick<PaymentRegion, "payment_providers">) {
  return (region.payment_providers ?? []).filter(
    (provider): provider is PaymentProvider => provider?.is_enabled === true,
  );
}

export const paymentRegionFields = [
  "id", "name", "currency_code", "countries.iso_2", "metadata",
  "payment_providers.id", "payment_providers.is_enabled",
];

export function isEgyptEgpRegion(region: PaymentRegion) {
  return (
    region.currency_code.toLowerCase() === "egp" &&
    region.countries?.length === 1 &&
    region.countries[0]?.iso_2?.toLowerCase() === "eg"
  );
}

export function readPaymentSettings(region: PaymentRegion) {
  return {
    region_id: region.id,
    region_name: region.name,
    instapay_url:
      typeof region.metadata?.instapay_url === "string"
        ? region.metadata.instapay_url
        : "",
    whatsapp_number:
      typeof region.metadata?.instapay_whatsapp_number === "string"
        ? region.metadata.instapay_whatsapp_number
        : "",
  };
}

export function isValidPaymentSettings(region: PaymentRegion) {
  const { instapay_url, whatsapp_number } = readPaymentSettings(region);
  try {
    return (
      new URL(instapay_url).protocol === "https:" &&
      /^\+[1-9]\d{7,14}$/.test(whatsapp_number)
    );
  } catch {
    return false;
  }
}
