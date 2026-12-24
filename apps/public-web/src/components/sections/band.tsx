import { CopyCode } from "./copy-code";
import { LinkButton, pick, type SectionContext, type SectionOf } from "./shared";

type Props = { section: SectionOf<"section.band">; ctx: SectionContext };
const tones = {
  // secondary-600, not 500: white body copy on #2979ff is 4:1, on #1559cf it is 6.2:1.
  blue: { band: "bg-secondary-600 text-white", sub: "text-white/90", button: "navy" },
  navy: { band: "bg-primary-500 text-paper-50 dark:bg-surface-sunken", sub: "text-paper-50/70", button: "lime" },
  lime: { band: "bg-signature-lime-500 text-primary-700", sub: "text-primary-700/75", button: "navy" },
} as const;

/** Hidden before startsAt and from endsAt on. */
function live(startsAt?: string | null, endsAt?: string | null, now = Date.now()) {
  return !(startsAt && Date.parse(startsAt) > now) && !(endsAt && Date.parse(endsAt) <= now);
}

/** #11 promo band: the offer on one side, the code in a navy chip with a copy button on the other. */
export function Band({ section, ctx }: Props) {
  if (!live(section.startsAt, section.endsAt)) return null;
  const title = pick(ctx.locale, section.titleEn, section.titleAr);
  if (!title) return null;
  const tone = tones[section.tone ?? "blue"];
  const body = pick(ctx.locale, section.bodyEn, section.bodyAr);
  const link = ctx.link(section.link);
  const code = section.code?.trim();
  return (
    <section dir={ctx.locale === "ar" ? "rtl" : "ltr"} aria-label={title} className={`${tone.band} px-gutter`}>
      <div className="mx-auto flex max-w-360 flex-wrap items-center justify-between gap-6 py-7">
        <div>
          <p className="font-display text-[clamp(1.375rem,2.4vw,2rem)] leading-[1.1] font-bold tracking-[-0.02em]">{title}</p>
          {body && <p className={`mt-1 ${tone.sub}`}>{body}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {code && <CopyCode code={code} locale={ctx.locale} />}
          {link?.label && <LinkButton link={link} variant={tone.button} />}
        </div>
      </div>
    </section>
  );
}
