import type { ReactNode, Ref } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { LegalLinks } from "../../../src/components/legal-links";
import { GuestAccountForm } from "./guest-account-form";

// fallow-ignore-next-line complexity -- checkout friction flow (docs/tasks/002-checkout-friction.md); split later.
export function CheckoutConfirmation({
  headingRef,
  orderReference,
  email,
  deliveryMethod,
  deliveryAddress,
  deliveryPhone,
  summary,
  paymentMethod,
  whatsappNumber,
  accountPassword,
}: {
  headingRef: Ref<HTMLHeadingElement>;
  orderReference?: string;
  email: string;
  deliveryMethod?: string;
  deliveryAddress: string;
  deliveryPhone?: string;
  summary: ReactNode;
  paymentMethod?: string;
  whatsappNumber?: string;
  /** Set when the guest asked for an account at Contact; it is created now that the order exists. */
  accountPassword?: string;
}) {
  const details = [
    ["Order reference", orderReference && `#${orderReference}`],
    ["Contact email", email],
    ["Delivery method", deliveryMethod],
    ["Delivery address", deliveryAddress],
    ["Delivery phone", deliveryPhone],
    ["Payment method", paymentMethod],
  ];
  const proofMessage = orderReference
    ? `Payment proof for order #${orderReference}`
    : "Payment proof for my Next Pull order";
  const whatsapp = whatsappNumber?.replace(/\D/g, "");

  return (
    <div className="mx-auto w-full max-w-6xl px-gutter py-10 sm:py-16">
      <div className="grid overflow-hidden rounded-xl border border-wax-line bg-card md:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)]">
        <div className="min-w-0 p-5 sm:p-9">
          <h1 ref={headingRef} tabIndex={-1} className="font-display text-3xl font-bold text-brand-ink sm:text-4xl">
            Thank you for your order
          </h1>
          <p className="mt-3 text-wax-muted">Your order has been placed.</p>
          <dl className="mt-6 divide-y divide-wax-line border-y border-wax-line text-sm">
            {details.map(([label, value]) => value && (
              <div key={label} className="grid gap-1 py-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-wax-muted">{label}</dt>
                <dd className="whitespace-pre-line break-words font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {paymentMethod && (
            <section className="mt-6 space-y-3" aria-labelledby="checkout-next-step">
              <h2 id="checkout-next-step" className="font-display font-semibold">What happens next</h2>
              {paymentMethod === "Cash on delivery" ? (
                <p className="text-sm">Pay the courier in cash when your order arrives.</p>
              ) : whatsapp ? (
                <>
                  <p className="text-sm">
                    After transferring, send your payment screenshot{orderReference ? " with your order reference" : ""} on WhatsApp.
                  </p>
                  <Button asChild>
                    <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(proofMessage)}`} target="_blank" rel="noreferrer">
                      Send payment proof <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </Button>
                </>
              ) : (
                <p className="text-sm">Keep your InstaPay transfer receipt for your records.</p>
              )}
            </section>
          )}
          {accountPassword && <GuestAccountForm password={accountPassword} />}
          <div className="mt-6">
            <TextLink asChild><Link href="/shop">Continue shopping</Link></TextLink>
          </div>
        </div>
        <div className="relative aspect-video bg-surface-well md:aspect-auto">
          <Image
            src="/checkout/order-placed.jpg"
            alt=""
            fill
            sizes="(min-width: 768px) 42vw, 100vw"
            className="object-cover"
          />
        </div>
      </div>
      <div className="mt-6">{summary}</div>
      <LegalLinks slugs={["privacy-policy", "refund-and-return-policy", "shipping-and-delivery-policy"]} className="mt-5 flex flex-wrap gap-4 text-sm" />
    </div>
  );
}
