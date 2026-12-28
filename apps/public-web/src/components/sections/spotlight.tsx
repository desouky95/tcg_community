import { Rail } from "@tcg/ui-web/components/patterns/rail";
import type { ReactNode } from "react";
import { LinkButton, SectionFrame, Spark, railLabels, h2, headingOf, introOf, lede, pick, tones, themeOf, type SectionContext, type SectionOf, type Theme } from "./shared";
import { resolveItemSource } from "../../lib/sections/item-source.server";
import { getStrapiURL } from "../../lib/cms/homepage.server";
import { resizedImage } from "../../lib/images";
import type { ResolvedLink } from "../../lib/catalog/storefront-navigation.server";

type Section = SectionOf<"section.spotlight">;
type Props = { section: Section; ctx: SectionContext };
type Picture = { key: string; src: string; alt: string; title?: string; href?: string };
type Copy = { heading: string; intro: string; body: string; badge: string; quote: string; attribution: string; ctas: ResolvedLink[]; points: { key: number; title: string; body: string }[] };
type View = { section: Section; ctx: SectionContext; copy: Copy; pictures: Picture[]; theme: Theme };

/** Live products replace the uploaded images when the section has a source. */
async function picturesOf(section: Section, ctx: SectionContext): Promise<Picture[]> {
  if (section.source) {
    const live = await resolveItemSource(section.source, ctx.page, ctx.locale).catch(() => null);
    if (live?.kind === "products")
      return live.products.flatMap((p) => (p.thumbnail ? [{ key: p.id, src: p.thumbnail, alt: p.title, title: p.title, href: `/shop/${p.handle}` }] : []));
  }
  return (section.media ?? []).flatMap((m) => {
    const alt = pick(ctx.locale, m.altEn, m.altAr);
    return m.image?.url ? [{ key: String(m.id), src: getStrapiURL(m.image.url), alt, title: pick(ctx.locale, m.titleEn, m.titleAr) || undefined, href: ctx.link(m.link)?.href }] : [];
  });
}

function copyOf(section: Section, ctx: SectionContext): Copy {
  const text = (en?: string | null, ar?: string | null) => pick(ctx.locale, en, ar);
  return {
    heading: headingOf(section.header, ctx.locale),
    intro: introOf(section.header, ctx.locale),
    body: text(section.bodyEn, section.bodyAr),
    badge: text(section.badgeEn, section.badgeAr),
    quote: text(section.quoteEn, section.quoteAr),
    attribution: text(section.attributionEn, section.attributionAr),
    ctas: (section.ctas ?? []).flatMap((c) => { const link = ctx.link(c); return link?.label ? [link] : []; }),
    points: (section.points ?? []).map((p) => ({ key: p.id, title: text(p.titleEn, p.titleAr), body: text(p.bodyEn, p.bodyAr) })),
  };
}

const image = (p: Picture, sizes: string, className: string) => <img key={p.key} {...resizedImage(p.src, sizes)} alt={p.alt} loading="lazy" className={className} />;
const linked = (p: Picture, node: ReactNode, className = "") =>
  p.href ? <a key={p.key} href={p.href} className={`group focus-ring ${className}`}>{node}</a> : <div key={p.key} className={className}>{node}</div>;

function Actions({ copy, primary, secondary, arrow = false }: { copy: Copy; primary: "lime" | "navy" | "ghost"; secondary: "ghost" | "outline"; arrow?: boolean }) {
  if (!copy.ctas.length) return null;
  return <div className="mt-8 flex flex-wrap gap-3">{copy.ctas.map((link, i) => <LinkButton key={link.href} link={link} variant={i === 0 ? primary : secondary} arrow={arrow && i === 0} />)}</div>;
}

/** #5 Collector Disk: a navy-to-deep brand panel, copy beside three fanned cards that spread on hover. */
function FanPanel({ copy, pictures }: View) {
  const fan = ["-translate-x-[95%] -translate-y-1/2 -rotate-[10deg] group-hover/panel:-translate-x-[110%] group-hover/panel:-rotate-[14deg]", "z-10 -translate-x-1/2 -translate-y-[54%]", "-translate-x-[5%] -translate-y-1/2 rotate-[10deg] group-hover/panel:translate-x-[10%] group-hover/panel:rotate-[14deg]"];
  return (
    <div className="group/panel grid overflow-hidden rounded-2xl bg-[linear-gradient(135deg,var(--color-primary-500)_0%,var(--color-deep-ink-950)_100%)] text-paper-50 min-[900px]:grid-cols-2">
      <div className="p-[clamp(32px,5vw,72px)]">
        {copy.badge && <p className="mb-5 inline-flex items-center gap-2 font-display text-[13px] font-semibold text-signature-lime-500"><Spark className="size-3.5" />{copy.badge}</p>}
        <h2 className={`${h2} text-[clamp(2rem,4vw,3.25rem)]`}>{copy.heading}</h2>
        {(copy.intro || copy.body) && <p className={`${lede} text-paper-50/70`}>{copy.intro || copy.body}</p>}
        {copy.points.length > 0 && (
          <ul role="list" className="mt-7 grid gap-2.5">
            {copy.points.map((p) => <li key={p.key} className="flex items-baseline gap-3 text-paper-50/70"><strong className="min-w-[74px] font-display font-semibold text-paper-50">{p.title}</strong>{p.body}</li>)}
          </ul>
        )}
        {/* Ghost on purpose: Collector Disk is "coming soon", and the lime badge is this panel's one emphasis. */}
        <Actions copy={copy} primary="ghost" secondary="ghost" arrow />
      </div>
      {pictures.length > 0 && (
        <div aria-hidden="true" className="relative min-h-[300px] min-[900px]:min-h-[380px]">
          {pictures.slice(0, 3).map((p, i) => image(p, "(min-width: 900px) 20vw, 40vw", `absolute top-1/2 left-1/2 aspect-[3/4] w-[42%] rounded-xl object-cover shadow-[0_24px_48px_-12px_rgb(0_0_0/0.6)] transition-transform duration-[600ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none ${pictures.length === 1 ? fan[1] : fan[i]}`))}
          <Spark className="absolute end-[14%] top-[12%] z-20 size-10 text-signature-lime-500" />
        </div>
      )}
    </div>
  );
}

/** #12 Pull of the week: one card tilted like it was just pulled, the collector's words beside it. */
function PullStory({ copy, pictures, theme }: View) {
  const c = tones[theme];
  const [card] = pictures;
  return (
    <div className="grid items-center gap-[clamp(32px,6vw,96px)] min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {card && (
        <div className="relative mx-auto w-full max-w-60 min-[900px]:max-w-[380px]">
          {linked(card, image(card, "(min-width: 900px) 380px, 240px", "aspect-[5/7] w-full -rotate-3 rounded-[14px] object-cover shadow-[0_32px_60px_-20px_rgb(16_27_45/0.55)] motion-reduce:rotate-0"), "block rounded-[14px]")}
          <Spark className="absolute -end-3.5 -top-4.5 size-10 text-signature-lime-500 drop-shadow-[0_2px_2px_rgb(16_27_45/0.4)]" />
        </div>
      )}
      <div>
        <h2 className={`${h2} mb-7 ${c.text}`}>{copy.heading}</h2>
        {copy.quote ? (
          <figure>
            <blockquote className={`font-display text-[clamp(1.5rem,2.8vw,2.25rem)] leading-[1.2] font-semibold tracking-[-0.02em] text-balance ${c.text}`}>“{copy.quote}”</blockquote>
            {copy.attribution && <figcaption className={`mt-5 text-[15px] ${c.muted}`}>{copy.attribution}</figcaption>}
          </figure>
        ) : copy.body && <p className={`${lede} ${c.muted}`}>{copy.body}</p>}
        <Actions copy={copy} primary={theme === "dark" ? "lime" : "navy"} secondary={theme === "dark" ? "ghost" : "outline"} />
      </div>
    </div>
  );
}

/** #18 Not just football: a tinted panel, a short pitch beside a staggered shelf of covers. */
function ShelfPanel({ copy, pictures, theme, ctx }: View) {
  const accent = theme === "accent";
  const c = tones[theme];
  return (
    <div className={`grid items-center gap-[clamp(24px,4vw,64px)] rounded-2xl p-[clamp(24px,4vw,56px)] min-[900px]:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] ${accent ? "bg-status-info-bg" : theme === "dark" ? "bg-deep-ink-950/40" : "bg-surface-well"}`}>
      <div>
        <h2 className={`${h2} text-[clamp(2rem,3.6vw,3rem)] ${c.text}`}>{copy.heading}</h2>
        {(copy.intro || copy.body) && <p className={`${lede} ${c.muted}`}>{copy.intro || copy.body}</p>}
        <Actions copy={copy} primary={theme === "dark" ? "lime" : "navy"} secondary={theme === "dark" ? "ghost" : "outline"} />
      </div>
      {pictures.length > 0 && (
        <Rail label={copy.heading || "Covers"} dark={theme === "dark"} gapClassName="gap-3.5" slideClassName="flex-[0_0_calc((100%-0.875rem)/2)] min-[900px]:flex-[0_0_calc((100%-2.625rem)/4)]" {...railLabels(ctx)}>
          {pictures.map((p) => (
            <div key={p.key} className="pt-2 pb-7">
              {linked(p, (
                <>
                  {image(p, "(min-width: 900px) 15vw, 45vw", "aspect-[3/4] w-full rounded-[10px] bg-paper-50 object-cover shadow-[0_16px_28px_-14px_rgb(16_27_45/0.45)] transition-transform duration-[400ms] ease-[cubic-bezier(0.2,0,0,1)] group-hover:-translate-y-2 motion-reduce:transition-none")}
                  {p.title && <span className={`mt-2.5 block font-display text-[0.9375rem] font-semibold [overflow-wrap:anywhere] ${c.text}`}>{p.title}</span>}
                </>
              ), "block rounded-[10px]")}
            </div>
          ))}
        </Rail>
      )}
    </div>
  );
}

/** Plain split for a single image: copy and points beside one picture. */
function SingleStory({ copy, pictures, theme, section }: View) {
  const c = tones[theme];
  const [card] = pictures;
  return (
    <div className="grid items-center gap-[clamp(32px,6vw,96px)] min-[900px]:grid-cols-2">
      <div className={section.mediaSide === "start" ? "min-[900px]:order-2" : ""}>
        {copy.badge && <p className={`mb-5 inline-flex items-center gap-2 font-display text-[13px] font-semibold ${theme === "dark" ? "text-signature-lime-500" : "text-accent-600"}`}><Spark className="size-3.5" />{copy.badge}</p>}
        <h2 className={`${h2} ${c.text}`}>{copy.heading}</h2>
        {(copy.intro || copy.body) && <p className={`${lede} ${c.muted}`}>{copy.intro || copy.body}</p>}
        {copy.points.length > 0 && (
          <ul role="list" className="mt-7 grid gap-2.5">
            {copy.points.map((p) => <li key={p.key} className={`flex items-baseline gap-3 ${c.muted}`}><strong className={`min-w-[74px] font-display font-semibold ${c.text}`}>{p.title}</strong>{p.body}</li>)}
          </ul>
        )}
        <Actions copy={copy} primary={theme === "dark" ? "lime" : "navy"} secondary={theme === "dark" ? "ghost" : "outline"} />
      </div>
      {card && linked(card, image(card, "(min-width: 900px) 45vw, 100vw", "w-full rounded-2xl bg-surface-well object-contain"), "block rounded-2xl")}
    </div>
  );
}

const VIEWS: Record<NonNullable<Section["mediaLayout"]>, (view: View) => ReactNode> = {
  fan: FanPanel,
  tilted: PullStory,
  shelf: ShelfPanel,
  single: SingleStory,
};

export async function Spotlight({ section, ctx }: Props) {
  const copy = copyOf(section, ctx);
  const pictures = await picturesOf(section, ctx);
  if (!copy.heading && !copy.body && !copy.quote && !pictures.length) return null;
  const theme = themeOf(section.header);
  // The fan panel carries its own navy field, so its band stays on the page colour.
  const band = section.mediaLayout === "fan" ? { ...section.header, theme: "light" as const } : section.header;
  return (
    <SectionFrame header={band} ctx={ctx} bare label={copy.heading || undefined}>
      {VIEWS[section.mediaLayout ?? "single"]({ section, ctx, copy, pictures, theme })}
    </SectionFrame>
  );
}
