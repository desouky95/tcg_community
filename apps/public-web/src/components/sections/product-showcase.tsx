import type { HttpTypes } from "@medusajs/types";
import { ProductCarousel } from "@tcg/ui-web/components/patterns/product-carousel";
import { Rail } from "@tcg/ui-web/components/patterns/rail";
import Link from "next/link";
import type { ReactNode } from "react";
import { ProductRow } from "../homepage-product-section";
import { ProductTile } from "./product-tile";
import { BudgetFilter } from "./budget-filter";
import { RecentlyViewed } from "./recently-viewed";
import { LinkButton, MoreLink, SectionFrame, railLabels, h2, headingOf, introOf, lede, tones, themeOf, type SectionContext, type SectionOf, type Theme } from "./shared";
import { resolveItemSource } from "../../lib/sections/item-source.server";
import { getMissingListVisuals } from "../../lib/catalog/product-card-visuals.server";
import { getPromotionBadges } from "../../lib/catalog/promotion-badges.server";
import { stockStatus } from "../../lib/catalog/collection-queries";
import { lowestProductPrice, productCardPrice } from "../../lib/catalog/homepage-product-queries";
import { getStrapiURL } from "../../lib/cms/homepage.server";
import { resizedImage } from "../../lib/images";

type Section = SectionOf<"section.product-showcase">;
type Product = HttpTypes.StoreProduct;
type Props = { section: Section; ctx: SectionContext };
type View = { section: Section; ctx: SectionContext; products: Product[]; tile: (p: Product) => ReactNode; theme: Theme };

const t = (ctx: SectionContext, en: string, ar: string) => (ctx.locale === "ar" ? ar : en);
const href = (p: Product) => `/shop/${p.handle}`;

function presets(value: unknown) {
  return Array.isArray(value) ? value.filter((n): n is number => Number.isInteger(n) && n > 0).sort((a, b) => a - b) : [];
}

/** Availability from Medusa: product type first, then stock. Status only, never an invented date. */
function Status({ product, ctx }: { product: Product; ctx: SectionContext }) {
  const type = product.type?.value;
  const [label, tone] =
    type === "Coming Soon" ? [t(ctx, "Coming soon", "قريبًا"), "bg-status-warning-bg text-status-warning-fg"]
    : type === "Pre-order" ? [t(ctx, "Pre-order", "حجز مسبق"), "bg-status-info-bg text-status-info-fg"]
    : stockStatus(product) === "out-of-stock" ? [t(ctx, "Sold out", "نفد"), "bg-surface-well text-brand-ink-muted"]
    : [t(ctx, "In stock", "متوفر"), "bg-status-info-bg text-status-info-fg"];
  return <span className={`rounded-md px-2.5 py-1.5 font-display text-xs font-semibold whitespace-nowrap ${tone}`}>{label}</span>;
}

/** #3 Next drops: a large feature tile with a caption card, then the rest as a list. */
function FeatureList({ section, ctx, products, theme }: View) {
  const [lead, ...rest] = products;
  const feature = section.featureImage?.url ? getStrapiURL(section.featureImage.url) : lead.thumbnail;
  const c = tones[theme];
  return (
    // A lone drop takes the full width instead of leaving an empty list column.
    <div className={`grid gap-[clamp(24px,4vw,64px)] ${rest.length ? "min-[900px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : ""}`}>
      <Link href={href(lead)} className="group focus-ring relative grid min-h-[380px] overflow-hidden rounded-2xl bg-surface-well min-[900px]:min-h-[460px]">
        {feature && <img {...resizedImage(feature, "(min-width: 900px) 58vw, 100vw")} alt={section.featureImage?.alternativeText ?? ""} loading="lazy" className={`absolute inset-0 size-full ${section.featureImage ? "object-cover" : "object-contain p-10"}`} />}
        <span className="relative m-4 flex items-end justify-between gap-4 self-end rounded-xl bg-paper-50 p-5 text-primary-700">
          <span>
            <span className="block font-display text-xl leading-[1.15] font-semibold tracking-[-0.02em]">{lead.title}</span>
            {productCardPrice(lead) && <span className="mt-1 block text-sm text-primary-700/70 tabular-nums">{productCardPrice(lead)}</span>}
          </span>
          <Status product={lead} ctx={ctx} />
        </span>
      </Link>
      {rest.length > 0 && <ul role="list">
        {rest.slice(0, 4).map((p, index) => (
          <li key={p.id}>
            <Link href={href(p)} className={`group focus-ring grid grid-cols-[64px_1fr_auto] items-center gap-4 border-b py-4 ${index === 0 ? "pt-0" : ""} ${c.line}`}>
              {p.thumbnail ? <img {...resizedImage(p.thumbnail, "64px")} alt="" loading="lazy" className="h-20 w-16 rounded-lg bg-surface-well object-contain" /> : <span className="h-20 w-16 rounded-lg bg-surface-well" />}
              <span>
                <span className={`block font-display text-base leading-tight font-semibold tracking-[-0.02em] ${c.hover} ${c.text}`}>{p.title}</span>
                <span className={`mt-0.5 block text-sm tabular-nums ${c.muted}`}>{productCardPrice(p)}</span>
              </span>
              <Status product={p} ctx={ctx} />
            </Link>
          </li>
        ))}
      </ul>}
    </div>
  );
}

/** #9 gift card: product on a quiet well, name, price in the display face. */
function GiftCard({ product }: { product: Product }) {
  return (
    <Link href={href(product)} className="group focus-ring grid h-full content-start gap-2.5 rounded-xl border border-paper-200 bg-white p-3 text-brand-ink transition-[border-color] hover:border-secondary-500 dark:border-border dark:bg-card">
      {product.thumbnail ? <img {...resizedImage(product.thumbnail, "(min-width: 900px) 22vw, 45vw")} alt="" loading="lazy" className="aspect-square w-full rounded-lg bg-paper-100 object-contain p-2.5 dark:bg-surface-well" /> : <span className="aspect-square rounded-lg bg-paper-100" />}
      <span className="font-display text-[0.9375rem] leading-[1.25] font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">{product.title}</span>
      <span className="font-display text-[0.9375rem] font-semibold tabular-nums">{productCardPrice(product)}</span>
    </Link>
  );
}

/** #10 chase card: 5:7 card art that tilts toward the light on hover. */
function ChaseCard({ product, theme }: { product: Product; theme: Theme }) {
  return (
    <Link href={href(product)} className="group focus-ring grid gap-2.5 rounded-[10px] [perspective:1000px]">
      <span className="block aspect-[5/7] overflow-hidden rounded-[10px] bg-primary-700 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.2,0,0,1)] [transform-style:preserve-3d] group-hover:[transform:rotateY(-8deg)_rotateX(4deg)_translateY(-6px)] group-hover:shadow-[0_24px_40px_-16px_rgb(0_0_0/0.7)] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        {product.thumbnail && <img {...resizedImage(product.thumbnail, "(min-width: 1024px) 15vw, 44vw")} alt={product.title} loading="lazy" className="size-full object-cover" />}
      </span>
      {/* The card's trait (e.g. "Hall of Fame · /50") lives in the product subtitle; no subtitle, no label. */}
      {product.subtitle?.trim() && <span className={`font-display text-xs font-semibold ${tones[theme].more}`}>{product.subtitle.trim()}</span>}
      <span className="font-display text-[0.9375rem] leading-[1.25] font-semibold [overflow-wrap:anywhere]">{product.title}</span>
    </Link>
  );
}

function ChaseRail({ section, ctx, products, theme }: View) {
  return (
    <Rail
      label={headingOf(section.header, ctx.locale) || "Cards"}
      dark={theme === "dark"}
      slideClassName="flex-[0_0_44%] sm:flex-[0_0_calc((100%-3rem)/4)] lg:flex-[0_0_calc((100%-5rem)/6)]"
      {...railLabels(ctx)}
    >
      {products.map((p) => <ChaseCard key={p.id} product={p} theme={theme} />)}
    </Rail>
  );
}

/** Split composition used by #17 and #20: statement and call to action on one side, the list on the other. */
function Split({ section, ctx, children, theme }: { section: Section; ctx: SectionContext; children: ReactNode; theme: Theme }) {
  const c = tones[theme];
  const intro = introOf(section.header, ctx.locale);
  const cta = ctx.link(section.header?.link);
  return (
    <div className="grid items-center gap-[clamp(32px,6vw,96px)] min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div>
        <h2 className={`${h2} ${c.text}`}>{headingOf(section.header, ctx.locale)}</h2>
        {intro && <p className={`${lede} ${c.muted}`}>{intro}</p>}
        {cta?.label && <div className="mt-8"><LinkButton link={cta} variant={theme === "dark" ? "lime" : "navy"} arrow /></div>}
      </div>
      {children}
    </div>
  );
}

/** #17 sold-out pair: greyed art that wakes on hover, with an honest stamp. */
function SoldOut({ section, products, ctx, theme }: View) {
  return (
    <Rail label={headingOf(section.header, ctx.locale) || "Sold out"} dark={theme === "dark"} gapClassName="gap-5" slideClassName="flex-[0_0_calc((100%-1.25rem)/2)]" {...railLabels(ctx)}>
      {products.map((p) => (
          <Link key={p.id} href={href(p)} className="group focus-ring grid gap-3 rounded-[10px]">
            <span className="relative block aspect-[5/7] overflow-hidden rounded-[10px] bg-surface-well">
              {p.thumbnail && <img {...resizedImage(p.thumbnail, "(min-width: 900px) 25vw, 45vw")} alt="" loading="lazy" className="size-full object-cover brightness-75 grayscale-[.85] transition-[filter] duration-500 group-hover:filter-none" />}
              <span className="absolute start-3 top-3 rounded-md bg-paper-50 px-2.5 py-1.5 font-display text-xs font-bold tracking-[0.06em] text-primary-700">{t(ctx, "SOLD OUT", "نفد")}</span>
            </span>
            <span className="font-display text-[0.9375rem] leading-[1.3] font-semibold [overflow-wrap:anywhere]">{p.title}</span>
          </Link>
      ))}
    </Rail>
  );
}

/** #20 ranked list: big rank chips. No demand bars until phase 3 provides real demand data. */
function Ranked({ products, theme }: View) {
  const c = tones[theme];
  return (
    <ol>
      {products.map((p, index) => (
        <li key={p.id}>
          <Link href={href(p)} className={`group focus-ring grid grid-cols-[56px_1fr_auto] items-center gap-4 border-b py-3.5 ${c.line}`}>
            <span className={`grid h-[72px] w-14 place-items-center rounded-lg border font-display text-lg font-bold tabular-nums ${theme === "dark" ? "border-paper-50/15 bg-deep-ink-950 text-signature-lime-500" : "border-divider-300 bg-primary-500 text-signature-lime-500"}`}>{index + 1}</span>
            <span className={`font-display text-base leading-tight font-semibold tracking-[-0.02em] [overflow-wrap:anywhere] ${c.hover} ${c.text}`}>{p.title}</span>
            <span className={`text-sm tabular-nums ${c.muted}`}>{productCardPrice(p)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function Grid({ section, ctx, products, tile, theme }: View) {
  return (
    <ProductCarousel label={headingOf(section.header, ctx.locale) || "Products"} dark={theme === "dark"} {...railLabels(ctx)}>
      {products.map((p) => <div key={p.id} className="h-full">{tile(p)}</div>)}
    </ProductCarousel>
  );
}

function composition(view: View): { body: ReactNode; split?: boolean } {
  const { section, ctx, products, theme } = view;
  const budget = section.controls === "budget" ? presets(section.budgetPresets) : [];
  if (budget.length)
    return { body: <BudgetFilter label={headingOf(section.header, ctx.locale) || t(ctx, "Gifts", "هدايا")} locale={ctx.locale} presets={budget} items={products.map((p) => ({ key: p.id, price: lowestProductPrice(p)?.calculated_amount ?? Infinity, node: <GiftCard product={p} /> }))} /> };
  if (section.cardStyle === "muted") return { body: <SoldOut {...view} />, split: true };
  if (section.layout === "ranked") return { body: <Ranked {...view} />, split: true };
  if (section.layout === "feature_list") return { body: <FeatureList {...view} /> };
  if (section.cardStyle === "collectible") return { body: <ChaseRail {...view} /> };
  if (section.layout === "grid") return { body: <Grid {...view} /> };
  return { body: <ProductRow label={headingOf(section.header, ctx.locale) || "Products"} products={products} dark={theme === "dark"} /> };
}

export async function ProductShowcase({ section, ctx }: Props) {
  const theme = themeOf(section.header);
  const result = await resolveItemSource(section.source, ctx.page, ctx.locale).catch(() => null);
  if (result?.kind === "recently_viewed")
    return <RecentlyViewed limit={result.limit} heading={headingOf(section.header, ctx.locale) || t(ctx, "Pick up where you left off", "كمّل من حيث توقفت")} locale={ctx.locale} exclude={ctx.page.kind === "product" ? ctx.page.id : undefined} />;
  if (result?.kind !== "products") return null;
  const { products } = result;
  const [visuals, badges] = await Promise.all([getMissingListVisuals(products), getPromotionBadges()]);
  const tile = (product: Product) => <ProductTile product={product} visuals={visuals} badges={badges} />;
  const { body, split } = composition({ section, ctx, products, tile, theme });
  if (split) return <SectionFrame header={section.header} ctx={ctx} bare><Split section={section} ctx={ctx} theme={theme}>{body}</Split></SectionFrame>;
  const chips = section.controls === "chips" ? (section.chips ?? []).flatMap((chip) => { const link = ctx.link(chip); return link?.label ? [link] : []; }) : [];
  const more = ctx.link(section.header?.link);
  const aside = chips.length ? (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip, index) => <Link key={`${index}-${chip.href}`} href={chip.href} className={`focus-ring inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium transition-colors ${tones[theme].chip}`}>{chip.label}</Link>)}
    </div>
  ) : more ? <MoreLink link={more} theme={theme} fallback={t(ctx, "View all", "عرض الكل")} /> : undefined;
  return <SectionFrame header={section.header} ctx={ctx} aside={aside}>{body}</SectionFrame>;
}
