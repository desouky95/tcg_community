import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { HeroSlider, Snowfall } from "@tcg/ui-web";
import {
  ProductSection,
  ProductSectionFallback,
} from "../../src/components/homepage-product-section";
import {
  getHomepage,
  getSeasonalTheme,
  mapHeroSlides,
  mediaURL,
} from "../../src/lib/cms/homepage.server";
import { resizedImage } from "../../src/lib/images";

type Sections = Extract<
  Awaited<ReturnType<typeof getHomepage>>,
  { kind: "ready" }
>["sections"];

export const metadata: Metadata = {
  title: "Football Trading Cards & Stickers in Egypt | Next Pull",
  description:
    "Shop Topps and Panini football trading cards, sticker albums, packs and missing lists in Egypt, priced in EGP.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Next Pull", url: "/" },
};

function renderSection(section: Sections[number], snow: boolean) {
  switch (section.__component) {
    case "homepage.collection-section":
      return (
        <Suspense
          fallback={<ProductSectionFallback heading={section.heading} />}
        >
          <ProductSection
            dark={
              section.__component === "homepage.collection-section" &&
              section.variant === "dark"
            }
            section={section}
          />
        </Suspense>
      );
    case "slider.hero-slider":
      return snow ? (
        // Seasonal snow stays on the dark hero; shop, account and checkout get the garland only.
        <div className="relative">
          <HeroSlider slides={mapHeroSlides(section.banners ?? [])} />
          <Snowfall className="pointer-events-none absolute inset-0 z-10 size-full" />
        </div>
      ) : (
        <HeroSlider slides={mapHeroSlides(section.banners ?? [])} />
      );
    case "homepage.banner-strip": {
      const image = mediaURL(section.image);
      return image ? (
        <div>
          <img
            {...resizedImage(image, "100vw")}
            alt={section.image?.alternativeText ?? ""}
            width={section.image?.width ?? undefined}
            height={section.image?.height ?? undefined}
            loading="lazy"
            className="h-auto w-full"
          />
        </div>
      ) : null;
    }
    default:
      return null;
  }
}

export default async function HomePage() {
  await io();
  const [homepage, seasonal] = await Promise.all([getHomepage(), getSeasonalTheme()]);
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
      {homepage.sections.map((section) => (
        <div key={`${section.__component}-${section.id}`}>
          {renderSection(section, Boolean(seasonal?.snow))}
        </div>
      ))}
    </>
  );
}

export const instant = false