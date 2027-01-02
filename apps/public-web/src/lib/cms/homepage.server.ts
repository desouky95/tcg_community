import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { HeroSlideItem } from "@tcg/ui-web/components/patterns/hero-slider";

import { StrapiError } from "@tcg/strapi-client";
import { strapiClient, strapiPublicOrigin } from "../clients/strapi.server";
import { resizedImage } from "../images";

// navigation.link targets are needed to build hrefs; product relations only for their Medusa id.
const linkPopulate = { populate: { image: true, page: true, blog: true } } as const;
const headerPopulate = { populate: { link: linkPopulate } } as const;
const sourcePopulate = { populate: { products: true, blogs: { populate: { cover: true } } } } as const;
const mediaItemPopulate = { populate: { image: true, link: linkPopulate, product: true } } as const;
const textItemPopulate = { populate: { iconImage: true, link: linkPopulate } } as const;

async function fetchHomepage() {
  "use cache";
  cacheLife("hours");
  cacheTag("strapi:storefront-content");
  return strapiClient.homepage.find(
    {
      status: "published",
      populate: {
        sections: {
          on: {
            "slider.hero-slider": {
              populate: {
                banners: { populate: ["web_image", "mobile_image"] },
              },
            },
            "homepage.banner-strip": { populate: { image: true, mobileImage: true, link: linkPopulate } },
            "homepage.collection-section": true,
            "section.product-showcase": {
              populate: { header: headerPopulate, source: sourcePopulate, featureImage: true, chips: linkPopulate },
            },
            "section.card-grid": {
              populate: { header: headerPopulate, source: sourcePopulate, items: mediaItemPopulate },
            },
            "section.spotlight": {
              populate: {
                header: headerPopulate,
                points: textItemPopulate,
                media: mediaItemPopulate,
                source: sourcePopulate,
                ctas: linkPopulate,
              },
            },
            "section.feature-strip": { populate: { header: headerPopulate, items: textItemPopulate } },
            "section.link-index": {
              populate: {
                header: headerPopulate,
                source: sourcePopulate,
                groups: { populate: { links: linkPopulate, viewAll: linkPopulate } },
              },
            },
            "section.band": { populate: { link: linkPopulate } },
            "section.variant-board": {
              populate: { header: headerPopulate, source: sourcePopulate, steps: textItemPopulate, cta: linkPopulate },
            },
            "section.form": { populate: { header: headerPopulate } },
            "section.customer-reviews": { populate: { header: headerPopulate } },
            "editorial.faq": { populate: { items: true, entries: true } },
          },
        },
      },
    },
    { cache: "no-store" },
  );
}

async function fetchPageTransition() {
  "use cache";
  cacheLife("hours");
  cacheTag("strapi:storefront-content");
  return strapiClient.pageTransition.find(
    {
      status: "published",
      populate: {
        packs: true,
      },
    },
    { cache: "no-store" },
  );
}

type Homepage = Awaited<ReturnType<typeof fetchHomepage>>;
type Section = NonNullable<Homepage["sections"]>[number];
type HeroBlock = Extract<Section, { __component: "slider.hero-slider" }>;
type Banner = NonNullable<HeroBlock["banners"]>[number];
type Media = Banner["web_image"];
type PageTransition = Awaited<ReturnType<typeof fetchPageTransition>>;
export type HomepageState =
  | { kind: "ready"; sections: Section[] }
  | { kind: "setup" }
  | { kind: "unavailable" };

export type PageTransitionState = PageTransition | null;

export async function getHomepage(): Promise<HomepageState> {
  try {
    const homepage = await fetchHomepage();
    return homepage
      ? { kind: "ready", sections: homepage.sections ?? [] }
      : { kind: "setup" };
  } catch (error) {
    return error instanceof StrapiError && error.status === 404
      ? { kind: "setup" }
      : { kind: "unavailable" };
  }
}

export function mediaURL(media: { url: string } | null | undefined): string | undefined {
  if (!media?.url) return;
  try {
    return new URL(media.url, strapiPublicOrigin).toString();
  } catch {
    return;
  }
}

export function mapHeroSlides(banners: Banner[] = []): HeroSlideItem[] {
  return banners.flatMap((banner) => {
    const web = mediaURL(banner.web_image);
    const mobile = mediaURL(banner.mobile_image);
    if (!banner.active || !banner.Title || !banner.url || !web) return [];

    if (!banner.url.startsWith("/") || banner.url.startsWith("//")) {
      try {
        if (!["http:", "https:"].includes(new URL(banner.url).protocol))
          return [];
      } catch {
        return [];
      }
    }
    const webImage = resizedImage(web, "100vw");
    const mobileImage = mobile ? resizedImage(mobile, "100vw") : undefined;
    return {
      title: banner.Title,
      subtitle: banner.subtitle,
      url: banner.url,
      web_image: webImage.src,
      web_srcset: webImage.srcSet,
      ...(mobileImage && { mobile_image: mobileImage.src, mobile_srcset: mobileImage.srcSet }),
    };
  }) as HeroSlideItem[];
}

export async function getPageTransition(): Promise<PageTransitionState> {
  try {
    return await fetchPageTransition();
  } catch {
    return null;
  }
}

async function fetchSeasonalTheme() {
  "use cache";
  cacheLife("hours");
  cacheTag("strapi:storefront-content");
  return strapiClient.seasonalTheme.find(
    { status: "published", populate: { logo: true, logo_dark: true } },
    { cache: "no-store" },
  );
}

// Unpublished (404) or Strapi down both mean the theme is off.
export async function getSeasonalTheme() {
  try {
    return await fetchSeasonalTheme();
  } catch {
    return null;
  }
}

export function getStrapiURL(path = "") {
  return process.env.NODE_ENV === "development" &&
    path.startsWith("/") &&
    !path.startsWith("//")
    ? `${strapiPublicOrigin}${path}`
    : path;
}
