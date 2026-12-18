import { Checkbox, Text } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { sdk } from "../../lib/client";
import { providerLabel } from "./provider-label";

type Rules = Record<string, string[]>;

/** Per delivery method, tick the only payment providers customers may use with it. */
export function DeliveryPaymentRules({ providers, rules, onChange, disabled }: {
  providers: string[];
  rules: Rules;
  onChange: (rules: Rules) => void;
  disabled?: boolean;
}) {
  const options = useQuery({
    queryKey: ["payment-rules-shipping-options"],
    // shortcut: first 100 shipping options only, paginate if the store ever has more.
    queryFn: () => sdk.admin.shippingOption.list({ fields: "id,name", limit: 100 }),
  });
  if (!providers.length) return null;
  return (
    <div className="grid gap-2 border-t pt-4">
      <Text weight="plus">Delivery payment rules</Text>
      <Text className="text-ui-fg-subtle">
        Tick providers to allow only them with a delivery method. Leave all unticked to allow every provider. Save settings to apply.
      </Text>
      {options.isPending && <Text role="status">Loading delivery methods…</Text>}
      {options.error && <Text role="alert" className="text-ui-fg-error">{options.error.message}</Text>}
      {options.data?.shipping_options.map((option) => (
        <fieldset key={option.id} className="grid gap-1">
          <legend><Text>{option.name}</Text></legend>
          <div className="flex flex-wrap gap-4">
            {providers.map((id) => {
              const allowed = rules[option.id] ?? [];
              return (
                <label key={id} className="flex items-center gap-2">
                  <Checkbox
                    checked={allowed.includes(id)}
                    disabled={disabled}
                    onCheckedChange={(checked) => onChange({
                      ...rules,
                      [option.id]: checked === true ? [...allowed, id] : allowed.filter((item) => item !== id),
                    })}
                  />
                  <Text size="small">{providerLabel(id)}</Text>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
