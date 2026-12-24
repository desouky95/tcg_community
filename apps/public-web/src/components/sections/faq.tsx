import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { EditorialMarkdown, proseClassName } from "../editorial/editorial-markdown";
import { h2, lede, pick, type SectionContext, type SectionOf } from "./shared";

type Props = { section: SectionOf<"editorial.faq">; ctx: SectionContext; aside?: ReactNode };
type Qa = { questionEn?: string | null; questionAr?: string | null; answerEn?: string | null; answerAr?: string | null };

/** #7 FAQ: heading and intro hold the left column, the questions open on the right. The first one starts open. */
export function Faq({ section, ctx, aside }: Props) {
  // Shared entries first, then questions typed into this block.
  const items = [...((section.entries ?? []) as Qa[]), ...((section.items ?? []) as Qa[])]
    .map((qa) => ({ question: pick(ctx.locale, qa.questionEn, qa.questionAr), answer: pick(ctx.locale, qa.answerEn, qa.answerAr) }))
    .filter((qa) => qa.question && qa.answer);
  if (!items.length) return null;
  const heading = pick(ctx.locale, section.headingEn, section.headingAr);
  const intro = pick(ctx.locale, section.introEn, section.introAr);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((qa) => ({ "@type": "Question", name: qa.question, acceptedAnswer: { "@type": "Answer", text: qa.answer } })),
  };
  return (
    <section dir={ctx.locale === "ar" ? "rtl" : "ltr"} aria-label={heading || undefined} className="px-gutter py-section">
      <div className="mx-auto grid max-w-360 gap-[clamp(32px,6vw,96px)] min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          {heading && <h2 className={`${h2} text-brand-ink`}>{heading}</h2>}
          {intro && <p className={`${lede} text-brand-ink-muted`}>{intro}</p>}
          {aside && <div className="mt-10">{aside}</div>}
        </div>
        <div>
          {items.map((qa, index) => (
            <details key={qa.question} open={index === 0} className="group border-b border-divider-300">
              <summary className="focus-ring flex cursor-pointer list-none justify-between gap-4 rounded py-[22px] font-display text-[1.0625rem] font-semibold tracking-[-0.01em] text-brand-ink [&::-webkit-details-marker]:hidden">
                {qa.question}
                <Plus aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-secondary-500 transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none" />
              </summary>
              <div className={`mb-[22px] max-w-[62ch] text-brand-ink-muted ${proseClassName}`}><EditorialMarkdown>{qa.answer}</EditorialMarkdown></div>
            </details>
          ))}
        </div>
      </div>
      {/* Escape "<" so CMS text cannot close the script tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </section>
  );
}
