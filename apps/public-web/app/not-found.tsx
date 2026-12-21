import type { Metadata } from "next";
import Link from "next/link";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import SharedLayout from "./(shared-layout)/layout";

export const metadata: Metadata = { title: "Page not found | Next Pull" };

/** Unmatched URLs render outside the route groups, so the storefront header and footer are added here. */
export default function NotFound() {
  return (
    <SharedLayout>
      <section className="mx-auto max-w-360 px-gutter py-section">
        <h1 className="font-display text-3xl font-semibold">Page not found</h1>
        <p className="mt-4">This page doesn’t exist or has moved.</p>
        <TextLink asChild className="mt-5">
          <Link href="/shop">Browse the shop</Link>
        </TextLink>
      </section>
    </SharedLayout>
  );
}
