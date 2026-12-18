import { defineRouteConfig } from "@medusajs/admin-sdk";
import {
  Button,
  Container,
  Heading,
  Input,
  Select,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { sdk } from "../../lib/client";
import { DeliveryPaymentRules } from "./delivery-payment-rules";
import { providerLabel } from "./provider-label";
import { ProductBlocklist } from "./product-blocklist";

const NO_FALLBACK = "none";

type RegionSettings = {
  region_id: string;
  region_name: string;
  instapay_url: string;
  whatsapp_number: string;
  egypt_egp: boolean;
  provider_ids: string[];
  fallback_payment_provider: string;
  shipping_payment_providers: Record<string, string[]>;
};

// Same shape regardless of tick order or emptied rules, so untouched drafts don't read as unsaved.
const comparable = (settings: RegionSettings) => JSON.stringify({
  ...settings,
  shipping_payment_providers: Object.fromEntries(Object.entries(settings.shipping_payment_providers)
    .filter(([, ids]) => ids.length).map(([optionId, ids]) => [optionId, [...ids].sort()]).sort()),
});

const PaymentSettingsPage = () => {
  const client = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, RegionSettings>>({});
  const { data, isLoading, error } = useQuery({
    queryKey: ["offline-payment-settings"],
    queryFn: () => sdk.client.fetch<{ regions: RegionSettings[] }>("/admin/payment-settings"),
  });
  useEffect(() => {
    if (data) setDrafts(Object.fromEntries(data.regions.map((region) => [region.region_id, region])));
  }, [data]);
  const save = useMutation({
    mutationFn: (settings: RegionSettings) =>
      sdk.client.fetch("/admin/payment-settings", {
        method: "POST",
        body: {
          region_id: settings.region_id,
          instapay_url: settings.instapay_url,
          whatsapp_number: settings.whatsapp_number,
          fallback_payment_provider: settings.fallback_payment_provider,
          shipping_payment_providers: settings.shipping_payment_providers,
        },
      }),
    onSuccess: async () => {
      toast.success("Payment settings saved");
      await client.invalidateQueries({ queryKey: ["offline-payment-settings"] });
    },
    onError: (cause) => toast.error(cause.message),
  });

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h1">Payment settings</Heading>
        <Text className="mt-2 text-ui-fg-subtle">
          Set a fallback for each region, limit payment providers per delivery method, and manage product payment blocks. InstaPay requires a valid payment link and WhatsApp number for Egypt / EGP checkout.
        </Text>
      </div>
      {isLoading ? (
        <Text className="px-6 py-4">Loading payment settings…</Text>
      ) : error ? (
        <Text role="alert" className="px-6 py-4 text-ui-fg-error">{error.message}</Text>
      ) : data?.regions.length ? (
        data.regions.map((region) => {
          const draft = drafts[region.region_id] ?? region;
          return (
            <section key={region.region_id} className="grid gap-4 px-6 py-5">
              <Heading level="h2">{region.region_name}</Heading>
              {region.egypt_egp && (
                <>
                  <label className="grid gap-1" htmlFor={`instapay-url-${region.region_id}`}>
                    <Text>InstaPay payment link</Text>
                    <Input
                      id={`instapay-url-${region.region_id}`}
                      type="url"
                      placeholder="https://…"
                      value={draft.instapay_url}
                      onChange={(event) => setDrafts((current) => ({ ...current, [region.region_id]: { ...draft, instapay_url: event.target.value } }))}
                    />
                  </label>
                  <label className="grid gap-1" htmlFor={`whatsapp-${region.region_id}`}>
                    <Text>WhatsApp number (international format)</Text>
                    <Input
                      id={`whatsapp-${region.region_id}`}
                      type="tel"
                      placeholder="+201234567890"
                      value={draft.whatsapp_number}
                      onChange={(event) => setDrafts((current) => ({ ...current, [region.region_id]: { ...draft, whatsapp_number: event.target.value } }))}
                    />
                  </label>
                </>
              )}
              <div className="grid gap-1">
                <Text>Fallback payment provider</Text>
                <Select
                  value={draft.fallback_payment_provider || NO_FALLBACK}
                  onValueChange={(value) => setDrafts((current) => ({
                    ...current,
                    [region.region_id]: { ...draft, fallback_payment_provider: value === NO_FALLBACK ? "" : value },
                  }))}
                >
                  <Select.Trigger aria-label={`Fallback payment provider for ${region.region_name}`}>
                    <Select.Value />
                  </Select.Trigger>
                  <Select.Content>
                    <Select.Item value={NO_FALLBACK}>No fallback</Select.Item>
                    {region.provider_ids.map((id) => <Select.Item key={id} value={id}>{providerLabel(id)}</Select.Item>)}
                  </Select.Content>
                </Select>
              </div>
              <DeliveryPaymentRules
                providers={region.provider_ids}
                rules={draft.shipping_payment_providers}
                disabled={save.isPending}
                onChange={(rules) => setDrafts((current) => ({
                  ...current,
                  [region.region_id]: { ...draft, shipping_payment_providers: rules },
                }))}
              />
              <div className="flex items-center gap-3">
                <Button
                  disabled={save.isPending || (region.egypt_egp && Boolean(draft.instapay_url) !== Boolean(draft.whatsapp_number))}
                  onClick={() => save.mutate(draft)}
                >
                  Save settings
                </Button>
                {comparable(draft) !== comparable(region) && (
                  <Text size="small" className="text-ui-fg-subtle" role="status">Unsaved changes</Text>
                )}
              </div>
              <ProductBlocklist regionId={region.region_id} providers={region.provider_ids} />
            </section>
          );
        })
      ) : (
        <Text className="px-6 py-4">No regions configured.</Text>
      )}
    </Container>
  );
};

export const config = defineRouteConfig({ label: "Payment settings" });
export const handle = { seo: () => ({ title: "Payment settings" }) };
export default PaymentSettingsPage;
