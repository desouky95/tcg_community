import type { Metadata } from "next";
import { WishlistItems } from "./wishlist-items";

export const metadata: Metadata = {
  title: "Wishlist | Next Pull",
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return (
    <section className="mx-auto max-w-6xl px-gutter pb-24 pt-12 text-primary-500 sm:pt-16">
      <h1 className="font-display text-[clamp(2rem,3vw,3rem)] font-semibold leading-[1.08] tracking-tight">
        Wishlist
      </h1>
      <p className="mt-3 max-w-prose text-wax-muted">
        Products you save stay here until you remove them. Sign in to keep them on every device.
      </p>
      <WishlistItems />
    </section>
  );
}
