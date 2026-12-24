import type { Metadata } from "next";
import { TrackOrderForm } from "./track-order-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Track your order | Next Pull",
  robots: { index: false, follow: false },
};

export default function TrackOrderPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-gutter py-10 sm:py-14">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Track your order
      </h1>
      <p className="mt-3 text-wax-muted">
        Enter your order number and the email or mobile number you used at
        checkout.
      </p>
      <TrackOrderForm />
    </main>
  );
}
