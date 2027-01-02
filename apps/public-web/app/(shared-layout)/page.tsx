import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { Suspense } from "react";
import { CustomerReviews } from "../../src/components/customer-reviews";
import { Sections } from "../../src/components/sections/registry";
import { getHomepage, getSeasonalTheme } from "../../src/lib/cms/homepage.server";

export const metadata: Metadata = {
  title: "Football Trading Cards & Stickers in Egypt | Next Pull",
  description:
    "Shop Topps and Panini football trading cards, sticker albums, packs and missing lists in Egypt, priced in EGP.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Next Pull", url: "/" },
};

export default async function HomePage() {
  await io();
  const [homepage, seasonal, cookieStore] = await Promise.all([getHomepage(), getSeasonalTheme(), cookies()]);
  const locale = cookieStore.get("i18next")?.value === "ar" ? "ar" : "en";
  if (homepage.kind !== "ready")
    return (
      <section className="mx-auto max-w-360 px-gutter py-section">
        <h1 className="font-display text-3xl font-semibold">
          {homepage.kind === "setup"
            ? "Our homepage is being prepared."
            : "The homepage is temporarily unavailable."}
        </h1>
        <p className="mt-4 text-wax-muted">
          {homepage.kind === "setup"
            ? "Explore the shop while we put things together."
            : "Please try again soon, or explore the shop."}
        </p>
        <Link
          className="focus-ring mt-6 inline-block underline underline-offset-4"
          href="/shop"
        >
          Visit the shop
        </Link>
      </section>
    );

  return (
    <>
      <h1 className="sr-only">Football trading cards and stickers in Egypt</h1>
      <Sections sections={homepage.sections} locale={locale} page={{ kind: "home" }} snow={Boolean(seasonal?.snow)} />
      <Suspense fallback={null}>
        <CustomerReviews locale={locale} />
      </Suspense>
    </>
  );
}

export const instant = false