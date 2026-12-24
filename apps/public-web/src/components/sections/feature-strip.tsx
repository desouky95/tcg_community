import { Box, Clock, CreditCard, Mail, MessageCircle, Phone, RotateCcw, ShieldCheck, Star, Truck } from "lucide-react";
import Link from "next/link";
import { SectionFrame, h2, headingOf, introOf, lede, pick, tones, themeOf, type SectionContext, type SectionOf } from "./shared";
import { getStrapiURL } from "../../lib/cms/homepage.server";

type Section = SectionOf<"section.feature-strip">;
type Props = { section: Section; ctx: SectionContext };
type TextItem = { icon?: string | null; iconImage?: { url?: string | null } | null };

const icons = { truck: Truck, shield: ShieldCheck, card: CreditCard, box: Box, phone: Phone, mail: Mail, return: RotateCcw, star: Star, chat: MessageCircle, clock: Clock } as const;

/** Uploaded icon wins; otherwise one from the fixed set, drawn in the wayfinding blue. */
function TextItemIcon({ item, className = "size-6" }: { item: TextItem; className?: string }) {
  if (item.iconImage?.url) return <img src={getStrapiURL(item.iconImage.url)} alt="" className={`${className} shrink-0 object-contain`} />;
  const Icon = item.icon ? icons[item.icon as keyof typeof icons] : undefined;
  return Icon ? <Icon aria-hidden="true" strokeWidth={1.75} className={`${className} shrink-0 text-secondary-500`} /> : null;
}

/** #4 trust line: one quiet row of promises between hairlines, not a card grid. */
function Inline({ section, ctx }: Props) {
  const c = tones[themeOf(section.header)];
  return (
    <ul role="list" className={`grid border-y min-[640px]:grid-cols-2 min-[900px]:grid-cols-4 ${c.line}`}>
      {(section.items ?? []).map((item) => {
        const link = ctx.link(item.link);
        const title = pick(ctx.locale, item.titleEn, item.titleAr);
        const body = pick(ctx.locale, item.bodyEn, item.bodyAr);
        return (
          <li key={item.id} className={`grid content-start gap-1.5 px-6 py-7 max-[639px]:[&+&]:border-t min-[640px]:max-[899px]:[&:nth-child(even)]:border-s min-[640px]:max-[899px]:[&:nth-child(n+3)]:border-t min-[900px]:[&+&]:border-s ${c.line}`}>
            <TextItemIcon item={item} className="mb-1.5 size-6" />
            <strong className={`font-display text-[1.0625rem] font-semibold tracking-[-0.01em] ${c.text}`}>
              {link ? <a href={link.href} className="focus-ring underline-offset-4 hover:underline">{title}</a> : title}
            </strong>
            {body && <span className={`text-sm ${c.muted}`}>{body}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** #14 help strip: a short promise beside link tiles (call, email, policies). */
function Tiles({ section, ctx }: Props) {
  const theme = themeOf(section.header);
  const c = tones[theme];
  const heading = headingOf(section.header, ctx.locale);
  const intro = introOf(section.header, ctx.locale);
  return (
    <div className={`grid items-center gap-8 border-t pt-10 min-[900px]:grid-cols-2 ${c.line}`}>
      <div>
        {heading && <h2 className={`${h2} text-[clamp(1.75rem,3vw,2.5rem)] ${c.text}`}>{heading}</h2>}
        {intro && <p className={`${lede} ${c.muted}`}>{intro}</p>}
      </div>
      <ul role="list" className="grid gap-3 sm:grid-cols-2">
        {(section.items ?? []).map((item) => {
          const link = ctx.link(item.link);
          const title = pick(ctx.locale, item.titleEn, item.titleAr);
          const body = pick(ctx.locale, item.bodyEn, item.bodyAr);
          const inner = (
            <>
              <TextItemIcon item={item} />
              <span className={`font-display text-[15px] font-semibold ${c.text}`}>
                {title}
                {body && <small className={`block font-sans text-[13px] font-normal ${c.muted}`} dir="auto">{body}</small>}
              </span>
            </>
          );
          const tile = `focus-ring flex min-h-[72px] items-center gap-3 rounded-xl border p-4 transition-colors ${c.line} ${link ? "hover:border-secondary-500" : ""}`;
          return (
            <li key={item.id}>
              {!link ? <div className={tile}>{inner}</div> : link.href.startsWith("/") ? <Link href={link.href} className={tile}>{inner}</Link> : <a href={link.href} className={tile}>{inner}</a>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FeatureStrip({ section, ctx }: Props) {
  if (!(section.items ?? []).some((item) => pick(ctx.locale, item.titleEn, item.titleAr))) return null;
  const tiles = section.layout === "tiles";
  return (
    <SectionFrame header={section.header} ctx={ctx} bare label={headingOf(section.header, ctx.locale) || (ctx.locale === "ar" ? "لماذا نيكست بول" : "Why shop with Next Pull")}>
      {tiles ? <Tiles section={section} ctx={ctx} /> : <Inline section={section} ctx={ctx} />}
    </SectionFrame>
  );
}
