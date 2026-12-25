import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useId, type ReactNode } from "react";
import type { HomepageState } from "../../lib/cms/homepage.server";
import type { ResolvedLink } from "../../lib/catalog/storefront-navigation.server";
import type { Locale, PageContext } from "../../lib/sections/item-source.server";

export type Section = Extract<HomepageState, { kind: "ready" }>["sections"][number];
export type SectionOf<C extends Section["__component"]> = Extract<Section, { __component: C }>;

export type SectionContext = {
  locale: Locale;
  page: PageContext;
  /** Resolves any navigation.link value; undefined when it has no safe href. */
  link: (entry: unknown) => ResolvedLink | undefined;
};

/** Arabic when present, else English: the fallback every editorial component uses. */
export const pick = (locale: Locale, en?: string | null, ar?: string | null) =>
  ((locale === "ar" && ar?.trim()) || en?.trim() || "");

export type Theme = "light" | "dark" | "accent";
type Header = {
  headingEn?: string | null;
  headingAr?: string | null;
  introEn?: string | null;
  introAr?: string | null;
  link?: unknown;
  theme?: Theme | null;
} | null | undefined;

/**
 * One palette per theme, shared by every renderer.
 * Dark is the navy brand field; on the site's dark theme it drops to the sunken navy so it still reads as a band.
 */
export const tones = {
  light: { surface: "", text: "text-brand-ink", muted: "text-brand-ink-muted", line: "border-divider-300", more: "text-brand-ink", hover: "group-hover:text-accent-600", chip: "border-divider-300 bg-card text-brand-ink hover:border-secondary-500 hover:text-accent-600" },
  dark: { surface: "bg-primary-500 text-paper-50 dark:bg-surface-sunken", text: "text-paper-50", muted: "text-paper-50/70", line: "border-paper-50/15", more: "text-signature-lime-500", hover: "group-hover:text-signature-lime-500", chip: "border-paper-50/20 text-paper-50/75 hover:border-secondary-500 hover:text-paper-50" },
  accent: { surface: "", text: "text-primary-700 dark:text-foreground", muted: "text-primary-700/75 dark:text-brand-ink-muted", line: "border-primary-700/15", more: "text-primary-700 dark:text-foreground", hover: "group-hover:text-accent-600", chip: "border-primary-700/20 text-primary-700 hover:border-secondary-500 dark:text-foreground" },
} as const;
export const themeOf = (header: Header): Theme => header?.theme ?? "light";

export const headingOf = (header: Header, locale: Locale) => pick(locale, header?.headingEn, header?.headingAr);
export const introOf = (header: Header, locale: Locale) => pick(locale, header?.introEn, header?.introAr);

export const h2 = "font-display text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.05] font-bold tracking-[-0.03em] text-balance";
export const lede = "mt-4 max-w-[52ch] text-[1.0625rem] text-pretty";

export function Arrow({ className = "size-4" }: { className?: string }) {
  return <ArrowRight aria-hidden="true" className={`${className} shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1`} />;
}

/** "All collections →": the section's secondary way out. */
export function MoreLink({ link, theme, fallback }: { link: ResolvedLink; theme: Theme; fallback: string }) {
  return (
    <Link href={link.href} className={`group focus-ring -my-2.5 inline-flex min-h-11 items-center gap-2 font-display text-[0.9375rem] font-semibold whitespace-nowrap ${tones[theme].more}`}>
      {link.label || fallback} <Arrow />
    </Link>
  );
}

// Each variant owns its border colour: a shared `border-transparent` would beat the ghost and outline borders.
const buttons = {
  lime: "border-transparent bg-signature-lime-500 text-primary-700 hover:brightness-110",
  navy: "border-transparent bg-primary-500 text-paper-50 hover:brightness-110 dark:bg-paper-50 dark:text-primary-700",
  ghost: "border-paper-50/40 text-paper-50 hover:border-paper-50/70 hover:bg-paper-50/10",
  outline: "border-divider-300 text-brand-ink hover:border-secondary-500 hover:text-accent-600",
} as const;

/** 50px control from DESIGN.md; external hrefs (tel:, mailto:) stay plain anchors. */
export function LinkButton({ link, variant = "navy", arrow = false }: { link: ResolvedLink; variant?: keyof typeof buttons; arrow?: boolean }) {
  const className = `group focus-ring inline-flex h-[50px] items-center justify-center gap-2.5 rounded-lg border px-5 font-display text-[0.9375rem] font-semibold transition-[filter,background-color,border-color,color] duration-200 ${buttons[variant]}`;
  const body = <>{link.label}{arrow && <Arrow />}</>;
  return link.href.startsWith("/") ? <Link className={className} href={link.href}>{body}</Link> : <a className={className} href={link.href}>{body}</a>;
}

/** Section title row: heading and intro on the start side, the more-link or extra controls on the end side. */
function SectionHeader({ header, ctx, aside, headingId }: { header: Header; ctx: SectionContext; aside?: ReactNode; headingId?: string }) {
  const heading = headingOf(header, ctx.locale);
  if (!heading) return null;
  const theme = themeOf(header);
  const intro = introOf(header, ctx.locale);
  const more = ctx.link(header?.link);
  return (
    <div className={`mb-8 flex flex-wrap items-end justify-between gap-6 border-b pb-6 ${tones[theme].line}`}>
      <div>
        <h2 id={headingId} className={`${h2} ${tones[theme].text}`}>{heading}</h2>
        {intro && <p className={`${lede} ${tones[theme].muted}`}>{intro}</p>}
      </div>
      {aside ?? (more && <MoreLink link={more} theme={theme} fallback={ctx.locale === "ar" ? "عرض الكل" : "View all"} />)}
    </div>
  );
}

/** Full-bleed band with the page gutter and the section rhythm. */
export function SectionFrame({ header, ctx, children, label, aside, bare = false }: {
  header: Header;
  ctx: SectionContext;
  children: ReactNode;
  label?: string;
  aside?: ReactNode;
  /** Skip the title row when the composition places the heading itself. */
  bare?: boolean;
}) {
  const headingId = useId();
  // Name the region by its visible heading when this frame renders it; otherwise fall back to a label.
  const labelledBy = !label && !bare && headingOf(header, ctx.locale) ? headingId : undefined;
  return (
    <section aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : label ?? (headingOf(header, ctx.locale) || undefined)} dir={ctx.locale === "ar" ? "rtl" : "ltr"} className={`${tones[themeOf(header)].surface} px-gutter py-section`}>
      <div className="mx-auto max-w-360">
        {!bare && <SectionHeader header={header} ctx={ctx} aside={aside} headingId={headingId} />}
        {children}
      </div>
    </section>
  );
}

/** Four-point spark from the brand signature. */
export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 0l2.8 9.2L24 12l-9.2 2.8L12 24l-2.8-9.2L0 12l9.2-2.8z" fill="currentColor" />
    </svg>
  );
}

/** Arabic prev/next labels for carousels; English falls back to the Rail defaults. */
export const railLabels = (ctx: Pick<SectionContext, "locale">) => (ctx.locale === "ar" ? { previousLabel: "السابق", nextLabel: "التالي", ofLabel: "من" } : {});
