"use client";

import { useRef, useState, type ComponentPropsWithRef, type ReactNode, type Ref } from "react";
import { Info } from "lucide-react";
import { Button, Field, Input, Surface, TextLink } from "../../primitives";

type InputProps = Omit<ComponentPropsWithRef<"input">, "size">;
export type CheckoutField = {
  name: string;
  label: string;
  input: InputProps;
  error?: string;
  wide?: boolean;
};
export type CheckoutOption = {
  id: string;
  label: string;
  detail?: ReactNode;
  /** Highlighted condition under the label, e.g. a payment limit. */
  note?: ReactNode;
  /** Shown but not selectable; pair with a `note` that says why. */
  unavailable?: boolean;
  input: InputProps;
};
export type CheckoutLine = {
  id: string;
  title: string;
  variant?: string | null;
  quantity: number;
  thumbnail?: string | null;
  total: string;
};

export function CheckoutProgress({
  steps,
  current,
}: {
  steps: readonly string[];
  current: number;
}) {
  return (
    <ol
      aria-label="Checkout progress"
      className="mt-8 grid grid-cols-4 gap-2 border-b border-wax-line pb-5"
    >
      {steps.map((label, index) => (
        <li
          key={label}
          aria-current={index === current ? "step" : undefined}
          className={`text-xs font-semibold sm:text-sm ${index === current ? "text-accent-500" : "text-wax-muted"}`}
        >
          <span className="me-1">{index + 1}.</span>
          {label}
        </li>
      ))}
    </ol>
  );
}
export function CheckoutContact({
  input,
  error,
}: {
  input: InputProps;
  error?: string;
}) {
  return (
    <div className="mt-6 max-w-xl">
      <p className="mb-5 text-wax-muted">
        Where should we send your order information?
      </p>
      <Field label="Email address" htmlFor="checkout-email" error={error}>
        <Input
          id="checkout-email"
          type="email"
          autoComplete="email"
          {...input}
        />
      </Field>
    </div>
  );
}
export function CheckoutChoices({
  legend,
  options,
  error,
  empty,
  notice,
}: {
  legend: string;
  options: CheckoutOption[];
  error?: string;
  empty?: string;
  /** Highlighted condition that applies to every option, read with the group. */
  notice?: ReactNode;
}) {
  const baseId = options[0]?.id ?? "checkout-choice";
  const errorId = `${baseId}-error`;
  const noticeId = `${baseId}-notice`;
  return (
    <fieldset className="mt-8" aria-describedby={notice ? noticeId : undefined}>
      <legend className="font-display text-lg font-semibold">{legend}</legend>
      {notice && (
        <p
          id={noticeId}
          className="mt-3 flex items-start gap-2.5 rounded-md border border-wax-gold bg-wax-gold/20 p-4 font-medium"
        >
          <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
          {notice}
        </p>
      )}
      <div className="mt-3 space-y-2">
        {options.map(({ id, label, detail, note, unavailable, input }) => (
          <label
            key={id}
            className={`flex min-h-control items-start gap-3 rounded-md border border-wax-line p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-checked:border-secondary-500 has-checked:bg-secondary-500/5 sm:items-center motion-reduce:transition-none ${unavailable ? "cursor-not-allowed bg-wax-line/10 text-wax-muted" : "cursor-pointer hover:border-primary-300"}`}
          >
            <input
              type="radio"
              {...input}
              disabled={unavailable || input.disabled}
              className="mt-0.5 size-5 shrink-0 accent-secondary-500 sm:mt-0"
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
            />
            {/* Phones stack the detail under the name; wider screens keep it on the right. */}
            <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <span className="flex min-w-0 flex-col gap-1.5">
                <span className="font-semibold">{label}</span>
                {note && (
                  <span
                    className={`inline-flex w-fit items-center gap-1.5 rounded-sm px-2 py-0.5 text-sm font-semibold ${unavailable ? "bg-wax-line/20" : "bg-wax-gold/30 text-wax-ink"}`}
                  >
                    <Info aria-hidden className="size-4 shrink-0" />
                    {note}
                  </span>
                )}
              </span>
              {detail && <span className="text-sm text-wax-muted sm:text-end">{detail}</span>}
            </span>
          </label>
        ))}
        {!options.length && empty && <p role="status">{empty}</p>}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-danger-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}
export function CheckoutDelivery({
  fields,
  addresses,
  onAddress,
  disabled,
  children,
}: {
  fields: CheckoutField[];
  addresses: { id: string; label: string }[];
  onAddress: (id: string) => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="mt-6">
      <p className="mb-5 text-wax-muted">Tell us where to send your order.</p>
      {addresses.length > 0 && (
        <div className="mb-6">
          <label
            htmlFor="saved-address"
            className="mb-2 block text-sm font-semibold"
          >
            Use a saved address
          </label>
          <select
            id="saved-address"
            defaultValue=""
            disabled={disabled}
            className="min-h-12 w-full rounded-md border border-wax-line bg-card px-3"
            onChange={(event) => onAddress(event.target.value)}
          >
            <option value="">Enter a new address</option>
            {addresses.map((address) => (
              <option key={address.id} value={address.id}>
                {address.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ name, label, input, error, wide }) => (
          <Field
            key={name}
            htmlFor={name}
            label={label}
            error={error}
            className={wide ? "sm:col-span-2" : ""}
          >
            <Input id={name} {...input} />
          </Field>
        ))}
      </div>
      {children}
    </div>
  );
}
export function CheckoutReview({
  email,
  address,
  deliveryMethod,
  paymentMethod = "Manual payment",
}: {
  email: string;
  deliveryMethod?: string;
  paymentMethod?: string;
  address: {
    first_name: string;
    last_name: string;
    address_1: string;
    address_2: string;
    city: string;
    province: string;
    postal_code: string;
    country_code: string;
  };
}) {
  return (
    <div className="mt-6 space-y-5">
      <div>
        <h3 className="font-semibold">Contact</h3>
        <p className="break-words">{email}</p>
      </div>
      <div>
        <h3 className="font-semibold">Delivery address</h3>
        <p>
          {address.first_name} {address.last_name}
          <br />
          {address.address_1}
          {address.address_2 && <>, {address.address_2}</>}
          <br />
          {address.city}, {address.province} {address.postal_code}
          <br />
          {address.country_code.toUpperCase()}
        </p>
      </div>
      {deliveryMethod && (
        <div>
          <h3 className="font-semibold">Delivery method</h3>
          <p>{deliveryMethod}</p>
        </div>
      )}
      <div>
        <h3 className="font-semibold">Payment</h3>
        <p>{paymentMethod}</p>
      </div>
      <p className="text-sm text-wax-muted">
        Review your items and final charges before placing your order.
      </p>
    </div>
  );
}
export function CheckoutActions({
  step,
  steps,
  busy,
  disabled,
  backDisabled,
  onBack,
  shopLink,
  submitLabel,
}: {
  step: number;
  steps: readonly string[];
  busy: boolean;
  disabled: boolean;
  backDisabled: boolean;
  onBack: () => void;
  shopLink: ReactNode;
  submitLabel: string;
}) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-wax-line pt-6">
      {step > 0 ? (
        <Button
          type="button"
          variant="ghost"
          disabled={busy || backDisabled}
          onClick={onBack}
        >
          Back to {steps[step - 1]}
        </Button>
      ) : (
        <TextLink asChild>{shopLink}</TextLink>
      )}
      <Button type="submit" loading={busy} disabled={disabled}>
        {submitLabel}
      </Button>
    </div>
  );
}
export function CheckoutHeading({
  title,
  headingRef,
}: {
  title: string;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  return (
    <h2
      ref={headingRef}
      tabIndex={-1}
      className="font-display text-2xl font-semibold"
    >
      {title}
    </h2>
  );
}
export function CheckoutStatus({
  title,
  message,
  children,
  headingRef,
  alert,
}: {
  title: string;
  message: string;
  children: ReactNode;
  headingRef?: Ref<HTMLHeadingElement>;
  alert?: boolean;
}) {
  return (
    <main className="mx-auto max-w-6xl px-gutter py-16">
      <h1
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="font-display text-3xl font-semibold"
      >
        {title}
      </h1>
      <p className="mt-5" role={alert ? "alert" : undefined}>
        {message}
      </p>
      <div className="mt-5">{children}</div>
    </main>
  );
}
export function CheckoutPromoCode({
  code,
  busy = false,
  message,
  onApply,
  onRemove,
}: {
  /** The code on the cart, if any. Only one code can be applied. */
  code?: string;
  busy?: boolean;
  message?: { text: string; error?: boolean };
  onApply: (code: string) => void;
  onRemove: () => void;
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const status = message && (
    <p className={message.error ? "m-0 text-xs text-danger-600 dark:text-red-300" : "m-0 text-xs text-wax-muted"} role={message.error ? "alert" : "status"}>
      {message.text}
    </p>
  );
  if (code)
    return (
      <div className="mt-5 grid gap-2 border-t border-wax-line pt-5">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span>
            Promo code <strong className="font-semibold">{code}</strong>
          </span>
          <Button
            variant="ghost"
            size="sm"
            loading={busy}
            aria-label={`Remove promo code ${code}`}
            onClick={() => {
              onRemove();
              requestAnimationFrame(() => inputRef.current?.focus());
            }}
          >
            Remove
          </Button>
        </div>
        {status}
      </div>
    );
  const apply = () => value.trim() && onApply(value.trim());
  return (
    <div className="mt-5 border-t border-wax-line pt-5">
      <Field label="Promo code" error={message?.error ? message.text : undefined}>
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            data-promo-input=""
            size="sm"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={50}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              apply();
            }}
          />
          <Button variant="outline" size="sm" loading={busy} disabled={!value.trim()} onClick={apply}>
            Apply
          </Button>
        </div>
      </Field>
      {!message?.error && status}
    </div>
  );
}
function SummaryContents({
  lines,
  subtotal,
  delivery,
  tax,
  discount,
  discountLabel = "Discount",
  total,
  promo,
}: {
  lines: CheckoutLine[];
  subtotal: string;
  delivery: string;
  tax: string;
  discount?: string;
  discountLabel?: string;
  total: string;
  /** Rendered between the lines and the totals, e.g. `CheckoutPromoCode`. */
  promo?: ReactNode;
}) {
  return (
    <div className="mt-5">
      {/* Long carts scroll inside the list so the promo field and totals stay in view. */}
      <div
        role="region"
        aria-label="Items in your order"
        tabIndex={0}
        className="max-h-[40vh] overflow-y-auto overscroll-contain pe-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-500"
      >
        <ul className="space-y-4">
          {lines.map((item) => (
            <li key={item.id} className="flex gap-3">
              {item.thumbnail && (
                <img
                  src={item.thumbnail}
                  alt=""
                  className="size-16 shrink-0 rounded-md bg-paper-200 object-contain"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{item.title}</p>
                {item.variant && (
                  <p className="text-sm text-wax-muted">{item.variant}</p>
                )}
                <p className="text-sm">Qty: {item.quantity}</p>
              </div>
              <span className="text-sm font-semibold">{item.total}</span>
            </li>
          ))}
        </ul>
      </div>
      {promo}
      <dl className="mt-5 space-y-2 border-t border-wax-line pt-5 text-sm">
        {[
          ["Subtotal", subtotal],
          ["Delivery", delivery],
          ["Tax", tax],
          ...(discount ? [[discountLabel, discount]] : []),
        ].map(([name, value]) => (
          <div key={name} className="flex justify-between">
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-wax-line pt-4 text-base font-bold">
          <dt>Total</dt>
          <dd>{total}</dd>
        </div>
      </dl>
    </div>
  );
}
export function CheckoutSummary(props: Parameters<typeof SummaryContents>[0]) {
  return (
    // Phones: summary and promo field come before the steps, so the code can be entered without scrolling past the form.
    <aside className="order-first lg:order-none lg:sticky lg:top-8 lg:self-start">
      <div className="rounded-xl border border-wax-line p-5 lg:hidden">
        <details>
          <summary className="cursor-pointer font-display text-lg font-semibold">
            Order summary · {props.total}
          </summary>
          <SummaryContents {...props} promo={undefined} />
        </details>
        {props.promo}
      </div>
      <Surface className="hidden rounded-xl p-6 lg:block">
        <h2 className="font-display text-xl font-semibold">Order summary</h2>
        <SummaryContents {...props} />
      </Surface>
    </aside>
  );
}
