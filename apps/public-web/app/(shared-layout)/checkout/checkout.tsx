"use client";

import Link from "next/link";
import {
  Accordion,
  Button,
  Field,
  Input,
  TextLink,
  CheckoutActions,
  CheckoutChoices,
  CheckoutContact,
  CheckoutDelivery,
  CheckoutReview,
  CheckoutStatus,
  CheckoutSummary,
} from "@tcg/ui-web";
import { LegalLinks } from "../../../src/components/legal-links";
import { money, stepKeys, steps, useCheckout } from "./use-checkout";
import { CheckoutConfirmation } from "./checkout-confirmation";
import { checkoutBindings } from "./checkout-bindings";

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
    codeSent,
    editContact,
    resendCode,
    address,
    savedAddresses,
    shipping,
    providers,
    providerId,
    instapay,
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
  } = state;
  const shopLink = <Link href="/shop">Continue shopping</Link>;
  const currency = cart?.currency_code ?? "egp";
  const cartTotal = cart?.total;
  if (load === "loading")
    return (
      <main className="mx-auto max-w-6xl px-gutter py-16">
        <p role="status">Loading checkout…</p>
      </main>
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
              : "Your cart is empty."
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
        total: money(item.total, currency),
      }))}
      subtotal={money(cart?.subtotal, currency)}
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
      total={money(cart?.total, currency)}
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
      />
    );
  }
  const contactSubmitLabel = codeSent
    ? "Verify email"
    : isSignedIn || furthestStep > 0
      ? "Continue to delivery"
      : isSignedIn === false
        ? "Send verification code"
        : "Continue";

  const panels = [
    <>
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
      {codeSent && (
        <div className="mt-6 max-w-xl space-y-3">
          <p role="status" className="text-wax-muted">
            Enter the 6-digit code sent to your email.
          </p>
          <Field label="Verification code" htmlFor="checkout-code" error={errors.code?.message}>
            <Input
              id="checkout-code"
              autoFocus
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={6}
              disabled={busy}
              {...register("code", {
                required: "Enter your verification code.",
                pattern: { value: /^\d{6}$/, message: "Enter the 6-digit code." },
              })}
            />
          </Field>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void resendCode()}>
            Resend code
          </Button>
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
        options={paymentOptions}
        error={errors.providerId?.message}
        empty="No supported payment methods are currently available. Please try again later or contact support."
      />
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
    <main className="mx-auto w-full max-w-7xl px-gutter py-10 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-primary-500 sm:text-4xl">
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
                  className="group min-h-14 px-4 py-3 font-display text-base hover:bg-paper-200/40 disabled:opacity-60 motion-reduce:[&>svg]:transition-none sm:px-6"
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
    </main>
  );
}
