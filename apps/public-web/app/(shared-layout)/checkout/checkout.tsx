"use client";

import Link from "next/link";
import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { Accordion } from "@tcg/ui-web/components/radix/accordion";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { Checkbox } from "@tcg/ui-web/components/radix/checkbox";
import { Field } from "@tcg/ui-web/components/primitives/field";
import { Input } from "@tcg/ui-web/components/primitives/input";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { CheckoutActions, CheckoutChoices, CheckoutContact, CheckoutDelivery, CheckoutReview, CheckoutPromoCode, CheckoutStatus, CheckoutSummary } from "@tcg/ui-web/components/patterns/checkout";
import { LegalLinks } from "../../../src/components/legal-links";
import { GoogleSignInButton } from "../../../src/components/GoogleSignInButton";
import { money, stepKeys, steps, useCheckout } from "./use-checkout";
import { CheckoutConfirmation } from "./checkout-confirmation";
import { checkoutBindings } from "./checkout-bindings";
import { enteredPromoCode, usePromoCode } from "./use-promo-code";

export function Checkout() {
  const state = useCheckout();
  const { addressFields, shippingOptions, paymentOptions, selectAddress } =
    checkoutBindings(state);
  const {
    cart,
    load,
    step,
    stepKey,
    furthestStep,
    stepTrigger,
    register,
    errors,
    email,
    isSignedIn,
    editContact,
    createAccount,
    getValues,
    setValue,
    address,
    savedAddresses,
    shipping,
    providers,
    providerId,
    instapay,
    shippingRule,
    promotionRule,
    setPromotionRule,
    setProviders,
    invalidateAfter,
    instapayTotalChange,
    setInstapayHandoff,
    error,
    busy,
    uncertain,
    order,
    heading,
    setError,
    setStep,
    loadCart,
    submit,
    setCart,
  } = state;
  const promo = usePromoCode(setCart, providerId || undefined, (payment) => {
    setProviders(payment.providers);
    setPromotionRule(payment.promotionRule);
    if (!providerId || payment.providers.some(({ id }) => id === providerId)) return true;
    setValue("providerId", "");
    invalidateAfter(2);
    return false;
  });
  const paymentLimits = [shippingRule, promotionRule && `Code ${promotionRule}`].filter(Boolean);
  const promoCode = enteredPromoCode(cart);
  // The summary renders the field twice (phone card and desktop panel); focus the one on screen.
  const focusPromoInput = () => {
    const input = [...document.querySelectorAll<HTMLInputElement>("[data-promo-input]")].find((el) => el.offsetParent);
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const shopLink = <Link href="/shop">Continue shopping</Link>;
  const currency = cart?.currency_code ?? "egp";
  const cartTotal = cart?.total;
  if (load === "loading")
    return (
      <div className="mx-auto max-w-6xl px-gutter py-16">
        <BrandLoader className="min-h-[50vh]" label="Loading checkout…" />
      </div>
    );
  if (load !== "ready")
    return (
      <CheckoutStatus
        title="Checkout"
        alert={load === "error"}
        message={
          load === "error"
            ? "Your cart is temporarily unavailable."
            : load === "completed"
              ? "This cart has already been completed. Check your orders before starting a new cart."
              : error || "Your cart is empty."
        }
      >
        {load === "error" ? (
          <Button onClick={() => void loadCart()}>Try again</Button>
        ) : (
          <TextLink asChild>
            <Link href="/shop">Return to shop</Link>
          </TextLink>
        )}
      </CheckoutStatus>
    );
  const deliveryMethod = cart?.shipping_methods?.map((method) => method.name).filter(Boolean).join(" · ");
  const paymentMethod = providerId === "pp_instapay_offline" ? "InstaPay"
    : providerId === "pp_cod_offline" ? "Cash on delivery" : undefined;
  const summary = (
    <CheckoutSummary
      lines={(cart?.items ?? []).map((item) => ({
        id: item.id,
        title: item.product_title || item.title,
        variant: item.variant_title,
        quantity: item.quantity,
        thumbnail: item.thumbnail,
        // Store carts don't return items.total by default; the line price before discounts matches the Subtotal row.
        total: money(item.unit_price * item.quantity, currency),
      }))}
      subtotal={money(cart?.item_subtotal, currency)}
      delivery={
        order !== null || cart?.shipping_methods?.length
          ? money(cart?.shipping_total, currency)
          : "Calculated at delivery"
      }
      tax={money(cart?.tax_total, currency)}
      discount={
        cart?.discount_total
          ? `−${money(cart.discount_total, currency)}`
          : undefined
      }
      discountLabel={promoCode ? `Discount (${promoCode})` : undefined}
      total={money(cart?.total, currency)}
      promo={
        order === null && (
          <CheckoutPromoCode
            code={promoCode}
            busy={promo.busy || busy}
            message={promo.message}
            onApply={(code) => void promo.apply(code)}
            onRemove={() => void promo.remove()}
          />
        )
      }
    />
  );
  if (order !== null) {
    const orderReference = order === "confirmed" ? undefined : String(order);
    const deliveryAddress = cart?.shipping_address ?? address;
    return (
      <CheckoutConfirmation
        headingRef={heading}
        orderReference={orderReference}
        email={cart?.email || email}
        deliveryMethod={deliveryMethod}
        deliveryAddress={[
          [deliveryAddress.first_name, deliveryAddress.last_name].filter(Boolean).join(" "),
          deliveryAddress.address_1,
          deliveryAddress.address_2,
          [deliveryAddress.city, deliveryAddress.province, deliveryAddress.postal_code].filter(Boolean).join(", "),
          deliveryAddress.country_code?.toUpperCase(),
        ].filter(Boolean).join("\n")}
        deliveryPhone={deliveryAddress.phone ?? undefined}
        summary={summary}
        paymentMethod={paymentMethod}
        whatsappNumber={providerId === "pp_instapay_offline" ? instapay?.whatsapp_number : undefined}
        accountPassword={isSignedIn === false && createAccount ? getValues("password") : undefined}
      />
    );
  }
  const contactSubmitLabel =
    isSignedIn !== null || furthestStep > 0 ? "Continue to delivery" : "Continue";

  const panels = [
    <>
      {isSignedIn === false && (
        <div className="mb-6 max-w-xl space-y-4">
          <GoogleSignInButton destination="public" returnTo="/checkout" divider="or continue as a guest" />
        </div>
      )}
      <CheckoutContact
        error={errors.email?.message}
        input={{
          disabled: busy,
          ...register("email", {
            required: "Enter your email address.",
            onChange: editContact,
            pattern: {
              value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
              message: "Enter a valid email address.",
            },
          }),
        }}
      />
      {isSignedIn === false && (
        <Field
          label="Phone number"
          htmlFor="checkout-phone"
          error={errors.address?.phone?.message}
          className="mt-4 max-w-xl"
        >
          <Input
            id="checkout-phone"
            type="tel"
            autoComplete="tel"
            required
            disabled={busy}
            {...register("address.phone", {
              validate: (value: string) =>
                value.trim() ? true : "Enter phone number.",
              onChange: editContact,
            })}
          />
        </Field>
      )}
      {isSignedIn === false && (
        <div className="mt-6 max-w-xl space-y-4">
          <label htmlFor="checkout-create-account" className="flex min-h-11 items-center gap-3">
            <Checkbox
              id="checkout-create-account"
              checked={createAccount}
              disabled={busy}
              onCheckedChange={(checked) => setValue("createAccount", checked === true)}
            />
            Create an account to track this order
          </label>
          {createAccount && (
            <>
              <p className="text-sm text-wax-muted">
                We’ll create it when you place your order, using your email, name and phone. You can verify your email and change your username later.
              </p>
              <Field label="Password" htmlFor="checkout-password" error={errors.password?.message}>
                <Input
                  id="checkout-password"
                  type="password"
                  autoComplete="new-password"
                  disabled={busy}
                  {...register("password", {
                    validate: (value, values) =>
                      !values.createAccount || (value.length >= 8 && value.length <= 32)
                        ? true
                        : "Use 8 to 32 characters.",
                  })}
                />
              </Field>
              <Field
                label="Confirm password"
                htmlFor="checkout-password-confirmation"
                error={errors.passwordConfirmation?.message}
              >
                <Input
                  id="checkout-password-confirmation"
                  type="password"
                  autoComplete="new-password"
                  disabled={busy}
                  {...register("passwordConfirmation", {
                    validate: (value, values) =>
                      !values.createAccount || value === values.password
                        ? true
                        : "Passwords don’t match.",
                  })}
                />
              </Field>
              <p className="text-xs text-wax-muted">
                By creating an account you agree to our terms and privacy policy.
              </p>
              <LegalLinks slugs={["terms-and-conditions", "privacy-policy"]} className="flex flex-wrap gap-4 text-sm" />
            </>
          )}
        </div>
      )}
    </>,
    <CheckoutDelivery
      fields={addressFields}
      disabled={busy}
      addresses={savedAddresses.map((item) => ({
        id: item.id,
        label: `${item.address_1}, ${item.city}`,
      }))}
      onAddress={selectAddress}
    >
      {shipping.length > 0 && (
        <CheckoutChoices
          legend="Delivery method"
          options={shippingOptions}
          error={errors.shippingId?.message}
        />
      )}
    </CheckoutDelivery>,
    <>
      <CheckoutChoices
        legend="Choose an available payment method."
        notice={paymentLimits.length > 0 && paymentOptions.length > 0 &&
          `${paymentLimits.join(" and ")} ${paymentLimits.length > 1 ? "accept" : "accepts"} ${paymentOptions.map(({ label }) => label).join(" or ")} only.`}
        options={paymentOptions}
        error={errors.providerId?.message}
        empty="No payment method is available for these items"
      />
      {!promoCode && (
        <p className="mt-4 text-sm">
          <TextLink asChild>
            <button type="button" onClick={focusPromoInput}>
              Have a promo code?
            </button>
          </TextLink>
        </p>
      )}
      {providerId === "pp_instapay_offline" &&
        instapay &&
        !instapayTotalChange &&
        cartTotal != null &&
        cartTotal > 0 && (
          <div className="mt-5 space-y-3 rounded-md border border-wax-line p-4">
            <p>Transfer {money(cartTotal, currency)} using InstaPay.</p>
            <Button asChild variant="outline">
              <a
                href={`/checkout/instapay?total=${encodeURIComponent(cartTotal)}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Pay with InstaPay (opens in a new tab)"
                onClick={() =>
                  setInstapayHandoff({
                    total: cartTotal,
                    whatsappNumber: instapay.whatsapp_number,
                  })
                }
              >
                Pay with InstaPay
              </a>
            </Button>
            <p className="text-sm text-muted-foreground">
              After placing your order, send your receipt on WhatsApp.
            </p>
          </div>
        )}
      {providerId === "pp_cod_offline" && (
        <p className="mt-5 rounded-md border border-wax-line p-4" role="status">
          Pay the courier in cash when your order arrives.
        </p>
      )}
    </>,
    <>
      <CheckoutReview email={email} address={address} deliveryMethod={deliveryMethod} paymentMethod={paymentMethod} />
      <LegalLinks
        slugs={["terms-and-conditions", "privacy-policy", "refund-and-return-policy", "shipping-and-delivery-policy"]}
        className="mt-5 flex flex-wrap gap-4 text-sm"
      />
    </>,
  ];

  const actions = (
    <>
      {instapayTotalChange && (
        <p role="alert" className="mt-6 text-sm">
          Your total changed after you opened InstaPay. If you already
          transferred,{" "}
          <TextLink
            href={`https://wa.me/${instapayTotalChange.whatsappNumber.replace(/\D/g, "")}`}
            target="_blank"
            rel="noreferrer"
          >
            contact us on WhatsApp
          </TextLink>{" "}
          before paying again.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-6 text-sm font-semibold text-danger-600"
        >
          {error}
        </p>
      )}
      <CheckoutActions
        step={step}
        steps={steps}
        busy={busy}
        backDisabled={uncertain}
        disabled={
          uncertain ||
          (step === 2 && !providers.length) ||
          (step === 3 && cart?.total == null)
        }
        onBack={() => {
          setError("");
          setStep(step - 1);
        }}
        shopLink={shopLink}
        submitLabel={
          step === 0
            ? contactSubmitLabel
            : step === 1
              ? shipping.length
                ? "Continue to payment"
                : "Find delivery methods"
              : step === 2
                ? "Review order"
                : "Place order"
        }
      />
    </>
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-gutter py-10 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-brand-ink sm:text-4xl">
        Checkout
      </h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:gap-16">
        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          className="min-w-0"
        >
          <Accordion.Root
            type="single"
            value={stepKey}
            onValueChange={(value) => {
              const index = stepKeys.findIndex((key) => key === value);
              if (index < 0 || index > furthestStep || busy || uncertain) return;
              setError("");
              setStep(index);
            }}
            className="divide-y divide-wax-line rounded-xl border border-wax-line bg-card"
          >
            {stepKeys.map((key, index) => (
              <Accordion.Item
                key={key}
                value={key}
                disabled={
                  index > furthestStep || (index !== step && (busy || uncertain))
                }
              >
                <Accordion.Trigger
                  ref={index === step ? stepTrigger : undefined}
                  aria-current={index === step ? "step" : undefined}
                  className="group min-h-14 px-4 py-3 font-display text-base hover:bg-surface-well/40 disabled:opacity-60 motion-reduce:[&>svg]:transition-none sm:px-6"
                >
                  <span className="me-auto">
                    {index + 1}. {steps[index]}
                  </span>
                  {index < furthestStep && index !== step && (
                    <span className="font-sans text-xs font-semibold text-wax-muted">
                      Complete
                    </span>
                  )}
                </Accordion.Trigger>
                <Accordion.Content className="px-4 pb-5 text-base text-wax-ink data-[state=closed]:hidden sm:px-6 sm:pb-6">
                  {index === step && (
                    <>
                      {panels[index]}
                      {actions}
                    </>
                  )}
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </form>
        {summary}
      </div>
    </div>
  );
}
