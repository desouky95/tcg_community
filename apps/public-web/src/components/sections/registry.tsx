import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { HeroSlider } from "@tcg/ui-web/components/patterns/hero-slider";
import { Snowfall } from "@tcg/ui-web/components/patterns/seasonal-banner/snowfall";
import { CustomerReviews } from "../customer-reviews";
import { ProductSection, ProductSectionFallback } from "../homepage-product-section";
import { mapHeroSlides, mediaURL } from "../../lib/cms/homepage.server";
import { getLinkResolver } from "../../lib/catalog/storefront-navigation.server";
import type { Locale, PageContext } from "../../lib/sections/item-source.server";
import { resizedImage } from "../../lib/images";
import { Band } from "./band";
import { CardGrid } from "./card-grid";
import { Faq } from "./faq";
import { FeatureStrip } from "./feature-strip";
import { LinkIndex } from "./link-index";
import { ProductShowcase } from "./product-showcase";
import { Spotlight } from "./spotlight";
import { VariantBoard } from "./variant-board";
import { Signup, SignupBox } from "./signup";
import { headingOf, pick, type Section, type SectionContext, type SectionOf } from "./shared";

const LINK_KINDS = new Set(["path", "category", "collection", "page", "blog", "contact"]);

/** Every navigation.link value inside the sections, so one resolver serves the whole page. */
function collectLinks(value: unknown, found: unknown[] = []): unknown[] {
  if (Array.isArray(value)) value.forEach((item) => collectLinks(item, found));
  else if (value && typeof value === "object") {
    const kind = (value as { kind?: unknown }).kind;
    if (typeof kind === "string" && LINK_KINDS.has(kind)) found.push(value);
    Object.values(value).forEach((item) => collectLinks(item, found));
  }
  return found;
}

const streamed = (node: ReactNode, fallback: ReactNode = null) => <Suspense fallback={fallback}>{node}</Suspense>;

function Hero({ section, snow }: { section: SectionOf<"slider.hero-slider">; snow: boolean }) {
  const slider = <HeroSlider slides={mapHeroSlides(section.banners ?? [])} />;
  // Seasonal snow stays on the dark hero; shop, account and checkout get the garland only.
  return snow ? (
    <div className="relative">
      {slider}
      <Snowfall className="pointer-events-none absolute inset-0 z-10 size-full" />
    </div>
  ) : slider;
}

type BannerStripSection = SectionOf<"homepage.banner-strip">;

const sizeOf = (media: BannerStripSection["mobileImage"]) => ({ width: media?.width ?? undefined, height: media?.height ?? undefined });

/** The strip's image, cropped to a fixed height, with its own phone image when set. */
function StripPicture({ section, src, alt }: { section: BannerStripSection; src: string; alt: string }) {
  const mobile = mediaURL(section.mobileImage);
  const phone = mobile ? resizedImage(mobile, "100vw") : undefined;
  return (
    <picture>
      {phone && <source media="(max-width: 767px)" srcSet={phone.srcSet ?? phone.src} sizes={phone.sizes} {...sizeOf(section.mobileImage)} />}
      <img
        {...resizedImage(src, "100vw")}
        alt={alt}
        {...sizeOf(section.image)}
        loading="lazy"
        // Near 7:1 at each breakpoint, so a 1600×230 image is barely cropped. Phones get more height for their own image.
        className={`w-full object-cover ${phone ? "h-36" : "h-14"} md:h-28 lg:h-40 xl:h-50`}
      />
    </picture>
  );
}

/** Full-width image between sections; the whole strip is the link when one is set. */
function BannerStrip({ section, ctx }: { section: BannerStripSection; ctx: SectionContext }) {
  const image = mediaURL(section.image);
  if (!image) return null;
  const link = ctx.link(section.link);
  const imageAlt = section.image?.alternativeText || "";
  if (!link) return <StripPicture section={section} src={image} alt={imageAlt} />;
  // The link label is translated, the media alt text is not.
  const strip = <StripPicture section={section} src={image} alt={link.label || imageAlt || pick(ctx.locale, "Shop now", "تسوّق الآن")} />;
  // Inset ring: outside, the screen edges and the next section would hide it.
  const className = "focus-ring block focus-visible:-outline-offset-4!";
  return link.href.startsWith("/") ? <Link href={link.href} className={className}>{strip}</Link> : <a href={link.href} className={className}>{strip}</a>;
}

type Renderers = { [C in Section["__component"]]?: (section: SectionOf<C>, ctx: SectionContext, snow: boolean) => ReactNode };

const RENDERERS: Renderers = {
  "slider.hero-slider": (section, _ctx, snow) => <Hero section={section} snow={snow} />,
  "homepage.banner-strip": (section, ctx) => <BannerStrip section={section} ctx={ctx} />,
  "homepage.collection-section": (section) =>
    streamed(<ProductSection dark={section.variant === "dark"} section={section} />, <ProductSectionFallback heading={section.heading} />),
  "section.product-showcase": (section, ctx) =>
    streamed(<ProductShowcase section={section} ctx={ctx} />, <ProductSectionFallback heading={headingOf(section.header, ctx.locale)} />),
  "section.card-grid": (section, ctx) => streamed(<CardGrid section={section} ctx={ctx} />),
  "section.spotlight": (section, ctx) => streamed(<Spotlight section={section} ctx={ctx} />),
  "section.feature-strip": (section, ctx) => <FeatureStrip section={section} ctx={ctx} />,
  "section.link-index": (section, ctx) => streamed(<LinkIndex section={section} ctx={ctx} />),
  "section.band": (section, ctx) => <Band section={section} ctx={ctx} />,
  "section.variant-board": (section, ctx) => streamed(<VariantBoard section={section} ctx={ctx} />),
  "editorial.faq": (section, ctx) => <Faq section={section} ctx={ctx} />,
  "section.form": (section, ctx) => streamed(<Signup section={section} ctx={ctx} />),
  "section.customer-reviews": (section, ctx) => streamed(<CustomerReviews section={section} ctx={ctx} />),
};

function render(section: Section, ctx: SectionContext, snow: boolean) {
  const renderer = RENDERERS[section.__component] as ((s: Section, c: SectionContext, snow: boolean) => ReactNode) | undefined;
  return renderer ? renderer(section, ctx, snow) : null;
}

/** Renders CMS sections for any page; phase 2 passes category, collection and product contexts. */
export async function Sections({ sections, locale, page, snow = false }: { sections: Section[]; locale: Locale; page: PageContext; snow?: boolean }) {
  const link = await getLinkResolver(locale, collectLinks(sections));
  const ctx: SectionContext = { locale, page, link };
  // A signup placed right after a FAQ joins it, as "FAQ + drop alerts" in the mockup: the box sits under the FAQ heading.
  return sections.map((section, index) => {
    const next = sections[index + 1];
    const previous = sections[index - 1];
    if (section.__component === "section.form" && previous?.__component === "editorial.faq") return null;
    const node = section.__component === "editorial.faq" && next?.__component === "section.form"
      ? <Faq section={section} ctx={ctx} aside={streamed(<SignupBox section={next} ctx={ctx} />)} />
      : render(section, ctx, snow);
    return <div key={`${section.__component}-${section.id}`}>{node}</div>;
  });
}
