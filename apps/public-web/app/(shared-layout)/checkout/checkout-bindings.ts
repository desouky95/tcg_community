import { fields, money, type useCheckout } from "./use-checkout";

const paymentLabel = (id: string) =>
  id === "pp_instapay_offline"
    ? "InstaPay"
    : id === "pp_cod_offline"
      ? "Cash on delivery"
      : "Manual payment";

export function checkoutBindings(state: ReturnType<typeof useCheckout>) {
  const {
    register,
    errors,
    busy,
    shipping,
    providers,
    setShipping,
    setValue,
    setProviders,
    setInstapay,
    confirmedShipping,
    clearErrors,
    savedAddresses,
    cart,
    invalidateAfter,
    paymentRules,
  } = state;
  const invalidateDelivery = () => {
    invalidateAfter(1);
    setShipping([]);
    setValue("shippingId", "");
    setValue("providerId", "");
    setProviders([]);
    setInstapay(null);
    confirmedShipping.current = "";
    clearErrors(["shippingId", "providerId"]);
  };
  const addressFields = fields.map(
    ({ key, label, required, autoComplete }) => ({
      name: key,
      label: `${label}${!required ? " (optional)" : ""}`,
      wide: key === "address_1" || key === "address_2",
      error: errors.address?.[key]?.message,
      input: {
        autoComplete,
        disabled: busy,
        ...(key === "phone" ? { type: "tel", required: true } : {}),
        ...register(`address.${key}`, {
          validate: (value: string) =>
            required && !value.trim()
              ? `Enter ${label.toLowerCase()}.`
              : key === "country_code" && !/^[a-z]{2}$/i.test(value.trim())
                ? "Enter a two-letter country code."
                : true,
          onChange: invalidateDelivery,
        }),
      },
    }),
  );
  const shippingOptions = shipping.map((option) => {
    const allowed = paymentRules[option.id];
    return {
      id: option.id,
      label: option.name,
      // Zero covers free and customer-paid methods (e.g. Uber by customer): nothing is charged here.
      detail: option.amount
        ? money(option.amount, cart?.currency_code ?? "egp")
        : "No charge at checkout",
      note: !allowed
        ? undefined
        : allowed.length
          ? `Pay by ${allowed.map(paymentLabel).join(" or ")} only`
          : "Not available for the items in your cart",
      unavailable: allowed?.length === 0,
      input: {
        value: option.id,
        disabled: busy,
        ...register("shippingId", {
          required: "Choose a delivery method.",
          onChange: () => invalidateAfter(1),
        }),
      },
    };
  });
  const paymentOptions = providers.map((provider) => ({
    id: provider.id,
    label: paymentLabel(provider.id),
    detail:
      provider.id === "pp_instapay_offline"
        ? "Transfer by InstaPay, then confirm by WhatsApp."
        : provider.id === "pp_cod_offline"
          ? "Pay the courier when your order arrives."
          : "No online payment is collected at checkout.",
    input: {
      value: provider.id,
      disabled: busy,
      ...register("providerId", {
        required: "Choose a payment method.",
        onChange: () => invalidateAfter(2),
      }),
    },
  }));
  const selectAddress = (id: string) => {
    const found = savedAddresses.find((item) => item.id === id);
    if (!found) return;
    for (const { key } of fields)
      setValue(`address.${key}`, found[key] ?? "", { shouldDirty: true });
    clearErrors("address");
    invalidateDelivery();
  };
  return { addressFields, shippingOptions, paymentOptions, selectAddress };
}
