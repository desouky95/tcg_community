import type { HttpTypes } from "@medusajs/types";
import { ProductCarousel } from "@tcg/ui-web/components/patterns/product-carousel";
import { Rail } from "@tcg/ui-web/components/patterns/rail";
import Link from "next/link";
import type { ReactNode } from "react";
import { VideoCard } from "./video-card";
import { Arrow, SectionFrame, railLabels, h2, lede, headingOf, introOf, pick, tones, themeOf, type SectionContext, type SectionOf } from "./shared";
import { resolveItemSource, type Card } from "../../lib/sections/item-source.server";
import { getHomepageProducts } from "../../lib/catalog/homepage-product-data";
import { productCardPrice } from "../../lib/catalog/homepage-product-queries";
import { getStrapiURL } from "../../lib/cms/homepage.server";
import { resizedImage } from "../../lib/images";

type Section = SectionOf<"section.card-grid">;
type Props = { section: Section; ctx: SectionContext };
type GridCard = Card & { badge?: string; price?: string; videoUrl?: string; alt?: string; linkLabel?: string };
type MediaItem = NonNullable<Section["items"]>[number];
type View = { cards: GridCard[]; section: Section; ctx: SectionContext };

/** A hand-made card; an attached product supplies the link, image and live price when the card has none. */
function manualCard(item: MediaItem, product: HttpTypes.StoreProduct | undefined, ctx: SectionContext): GridCard[] {
  const text = (en?: string | null, ar?: string | null) => pick(ctx.locale, en, ar) || undefined;
  const videoUrl = item.videoUrl?.trim() || undefined;
  const link = ctx.link(item.link);
  const href = link?.href ?? (product?.handle ? `/shop/${product.handle}` : videoUrl);
  const title = text(item.titleEn, item.titleAr) ?? product?.title;
  if (!title || !href) return [];
  return [{
    key: String(item.id),
    title,
    subtitle: text(item.subtitleEn, item.subtitleAr),
    badge: text(item.badgeEn, item.badgeAr),
    image: item.image?.url ? getStrapiURL(item.image.url) : product?.thumbnail ?? undefined,
    alt: text(item.altEn, item.altAr),
    href,
    linkLabel: link?.label,
    price: product ? [product.title, productCardPrice(product)].filter(Boolean).join(" · ") : undefined,
    videoUrl,
  }];
}

async function manualCards(section: Section, ctx: SectionContext): Promise<GridCard[]> {
  const items = section.items ?? [];
  const ids = items.flatMap((item) => (item.product?.medusaId ? [item.product.medusaId] : []));
  const products = ids.length ? await getHomepageProducts(ids).catch(() => []) : [];
  const byId = new Map(products.map((p) => [p.id, p]));
  return items.flatMap((item) => manualCard(item, item.product?.medusaId ? byId.get(item.product.medusaId) : undefined, ctx));
}

async function cardsOf(section: Section, ctx: SectionContext): Promise<GridCard[]> {
  if (!section.source || section.source.kind === "manual") return manualCards(section, ctx);
  const result = await resolveItemSource(section.source, ctx.page, ctx.locale).catch(() => null);
  return result?.kind === "cards" ? result.cards : [];
}

const aspects = { portrait: "aspect-[3/4]", square: "aspect-square", landscape: "aspect-[16/10]" } as const;
const img = (src: string, sizes: string, className: string, alt = "") => <img {...resizedImage(src, sizes)} alt={alt} loading="lazy" className={className} />;
/** #1 album tile: cover, an optional tag on the art, title and a quiet subtitle. */
function AlbumTile({ card, section, ctx }: { card: GridCard } & Omit<View, "cards">) {
  const t = tones[themeOf(section.header)];
  return (
    <Link href={card.href} className="group focus-ring block rounded-xl">
      <span className={`relative block overflow-hidden rounded-xl bg-surface-well ${aspects[section.aspect ?? "portrait"]}`}>
        {card.image && img(card.image, "(min-width: 1024px) 15vw, 45vw", "size-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-[1.04] motion-reduce:transition-none", card.alt)}
        {card.badge && <span className="absolute start-2 bottom-2 rounded-md bg-paper-50 px-2 py-1 font-display text-[11px] font-semibold tracking-[0.04em] text-primary-700">{card.badge}</span>}
      </span>
      <span className={`mt-3 block font-display text-base leading-tight font-semibold tracking-[-0.02em] [overflow-wrap:anywhere] ${t.text}`}>{card.title}</span>
      {(card.subtitle || card.price) && <span className={`mt-0.5 block text-sm ${t.muted}`}>{card.price ?? card.subtitle}</span>}
    </Link>
  );
}

function Reel({ card, ctx }: { card: GridCard; ctx: SectionContext }) {
  return <VideoCard url={card.videoUrl!} poster={card.image} title={card.title} subtitle={card.subtitle} playLabel={ctx.locale === "ar" ? "شغّل الفيديو" : "Play video"} />;
}

function RailView({ cards, section, ctx }: View) {
  const reels = cards.some((card) => card.videoUrl);
  return (
    <Rail
      label={headingOf(section.header, ctx.locale) || "Cards"}
      dark={themeOf(section.header) === "dark"}
      slideClassName={reels ? "flex-[0_0_clamp(180px,19vw,240px)]" : "flex-[0_0_clamp(150px,15vw,200px)]"}
      {...railLabels(ctx)}
    >
      {cards.map((card) => (card.videoUrl ? <Reel key={card.key} card={card} ctx={ctx} /> : <AlbumTile key={card.key} card={card} section={section} ctx={ctx} />))}
    </Rail>
  );
}

/** #15 competition tiles: image fills the tile, title and arrow sit on a deep scrim. */
function OverlayTile({ card }: { card: GridCard }) {
  return (
    <Link href={card.href} className="group focus-ring relative isolate grid aspect-[4/5] content-end overflow-hidden rounded-xl bg-primary-500 text-paper-50">
      {card.image && img(card.image, "(min-width: 900px) 25vw, 50vw", "absolute inset-0 -z-20 size-full object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-105 motion-reduce:transition-none", card.alt)}
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(16_27_45/0)_35%,rgb(8_8_8/0.92)_100%)]" />
      <span className="flex items-end justify-between gap-3 p-5">
        <span className="font-display text-[clamp(1.125rem,1.8vw,1.5rem)] leading-[1.15] font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{card.title}</span>
        <Arrow className="size-4 text-signature-lime-500" />
      </span>
    </Link>
  );
}

function GridView({ cards, section, ctx }: View) {
  return (
    <ProductCarousel label={headingOf(section.header, ctx.locale) || "Cards"} dark={themeOf(section.header) === "dark"} {...railLabels(ctx)}>
      {cards.map((card) =>
        card.videoUrl ? <Reel key={card.key} card={card} ctx={ctx} /> : section.textOverlay ? <OverlayTile key={card.key} card={card} /> : <AlbumTile key={card.key} card={card} section={section} ctx={ctx} />,
      )}
    </ProductCarousel>
  );
}

/** #6 editorial shelf: one large story, the rest as a side list. */
function ShelfView({ cards, section }: View) {
  const t = tones[themeOf(section.header)];
  const [lead, ...rest] = cards;
  const story = (card: GridCard, big: boolean) => (
    <Link href={card.href} className={`group focus-ring grid gap-3.5 rounded-xl ${big ? "" : `grid-cols-[96px_1fr] items-start border-b pb-6 sm:grid-cols-[140px_1fr] ${t.line}`}`}>
      <span className={`block overflow-hidden rounded-xl bg-surface-well ${big ? "aspect-[16/10]" : "aspect-square"}`}>
        {card.image && img(card.image, big ? "(min-width: 900px) 58vw, 100vw" : "140px", "size-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-[1.03] motion-reduce:transition-none", card.alt)}
      </span>
      <span className="grid gap-2">
        <span className={`font-display leading-[1.15] font-semibold tracking-[-0.02em] text-balance ${t.hover} ${big ? "text-[clamp(1.5rem,2.4vw,2rem)]" : "text-xl"} ${t.text}`}>{card.title}</span>
        {big && card.subtitle && <span className={t.muted}>{card.subtitle}</span>}
      </span>
    </Link>
  );
  return (
    <div className="grid gap-[clamp(24px,4vw,56px)] min-[900px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      {story(lead, true)}
      {rest.length > 0 && <div className="grid content-start gap-6">{rest.slice(0, 3).map((card) => <div key={card.key}>{story(card, false)}</div>)}</div>}
    </div>
  );
}

/** #16 "start here": columns divided by hairlines, each a product, a promise and a way in. */
function ColumnsView({ cards, section, ctx }: View) {
  const theme = themeOf(section.header);
  const t = tones[theme];
  return (
    <div className={`border-t ${t.line}`}>
      <Rail label={headingOf(section.header, ctx.locale) || "Start here"} dark={theme === "dark"} gapClassName="gap-0" slideClassName="flex-[0_0_85%] min-[640px]:flex-[0_0_50%] min-[900px]:flex-[0_0_33.3333%]" {...railLabels(ctx)}>
      {cards.map((card, index) => (
        <article key={card.key} className={`grid h-full grid-rows-[auto_auto_1fr_auto] gap-3.5 pe-7 pt-8 pb-2 ${index ? `border-s ps-7 ${t.line}` : ""}`}>
          {card.image ? img(card.image, "120px", "h-[140px] w-[120px] object-contain", card.alt) : <span />}
          <h3 className={`font-display text-2xl leading-[1.15] font-semibold tracking-[-0.02em] ${t.text}`}>{card.title}</h3>
          <p className={t.muted}>{card.subtitle}</p>
          <div>
            {card.price && <p className={`font-display text-[0.9375rem] font-semibold tabular-nums ${t.text}`}>{card.price}</p>}
            <Link href={card.href} className={`group focus-ring mt-1 inline-flex min-h-11 items-center gap-2 font-display text-[0.9375rem] font-semibold ${t.more}`}>
              {card.linkLabel || card.title} <Arrow />
            </Link>
          </div>
        </article>
      ))}
    </Rail>
    </div>
  );
}

function FullView({ cards }: View) {
  const [card] = cards;
  return (
    <Link href={card.href} className="group focus-ring relative block overflow-hidden rounded-2xl bg-surface-well">
      {card.image && img(card.image, "100vw", "aspect-[21/9] w-full object-cover max-sm:aspect-[4/3]", card.alt)}
      <span className="absolute start-4 bottom-4 rounded-xl bg-paper-50 p-5 text-primary-700">
        <span className="block font-display text-xl font-semibold tracking-[-0.02em]">{card.title}</span>
        {card.subtitle && <span className="mt-1 block text-sm text-primary-700/75">{card.subtitle}</span>}
      </span>
    </Link>
  );
}

const VIEWS: Record<NonNullable<Section["layout"]>, (view: View) => ReactNode> = {
  rail: RailView,
  grid: GridView,
  shelf: ShelfView,
  columns: ColumnsView,
  full: FullView,
};

export async function CardGrid({ section, ctx }: Props) {
  const cards = await cardsOf(section, ctx);
  if (!cards.length) return null;
  const layout = section.layout ?? "grid";
  // "Start here" reads as a statement, so its heading stands alone without the divided title row.
  if (layout === "columns") {
    const t = tones[themeOf(section.header)];
    const heading = headingOf(section.header, ctx.locale);
    const intro = introOf(section.header, ctx.locale);
    return (
      <SectionFrame header={section.header} ctx={ctx} bare>
        {heading && <h2 className={`${h2} ${t.text}`}>{heading}</h2>}
        {intro && <p className={`${lede} mb-8 ${t.muted}`}>{intro}</p>}
        {VIEWS.columns({ cards, section, ctx })}
      </SectionFrame>
    );
  }
  return <SectionFrame header={section.header} ctx={ctx}>{VIEWS[layout]({ cards, section, ctx })}</SectionFrame>;
}
