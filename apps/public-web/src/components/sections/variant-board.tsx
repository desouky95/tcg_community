import { FinderBoard } from "./finder-board";
import { LinkButton, SectionFrame, h2, headingOf, introOf, lede, pick, tones, themeOf, type SectionContext, type SectionOf } from "./shared";
import { resolveItemSource } from "../../lib/sections/item-source.server";

type Props = { section: SectionOf<"section.variant-board">; ctx: SectionContext };

/** #2 missing-list finder: the promise and numbered steps beside a compact board to tap your gaps. */
export async function VariantBoard({ section, ctx }: Props) {
  const result = await resolveItemSource(section.source, ctx.page, ctx.locale).catch(() => null);
  // shortcut: the board reads the missing-list card API, so only missing-list products show; other variant sets need their own loader.
  const boards = result?.kind === "products"
    ? result.products.filter((p) => p.metadata?.type === "missing_list" && p.handle).slice(0, 6).map((p) => ({ id: p.id, title: p.title, cover: p.thumbnail ?? undefined, href: `/shop/${p.handle}` }))
    : [];
  if (!boards.length) return null;
  const theme = themeOf(section.header);
  const c = tones[theme];
  const intro = introOf(section.header, ctx.locale);
  const cta = ctx.link(section.cta);
  const steps = (section.steps ?? []).map((step) => ({ key: step.id, title: pick(ctx.locale, step.titleEn, step.titleAr), body: pick(ctx.locale, step.bodyEn, step.bodyAr) }));
  return (
    <SectionFrame header={section.header} ctx={ctx} bare>
      <div className="grid items-center gap-[clamp(32px,5vw,80px)] min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 className={`${h2} text-[clamp(2.25rem,5vw,4.25rem)] ${c.text}`}>{headingOf(section.header, ctx.locale)}</h2>
          {intro && <p className={`${lede} ${c.muted}`}>{intro}</p>}
          {steps.length > 0 && (
            <ol className="my-8 grid gap-3.5">
              {steps.map((step, index) => (
                <li key={step.key} className={`grid grid-cols-[28px_1fr] gap-3 ${c.muted}`}>
                  <span className={`grid size-7 place-items-center rounded-lg border font-display text-[13px] font-semibold ${c.line} ${c.text}`}>{index + 1}</span>
                  <span><strong className={`font-semibold ${c.text}`}>{step.title}.</strong> {step.body}</span>
                </li>
              ))}
            </ol>
          )}
          {cta?.label && <LinkButton link={cta} variant={theme === "dark" ? "lime" : "navy"} arrow />}
        </div>
        <FinderBoard boards={boards} locale={ctx.locale} />
      </div>
    </SectionFrame>
  );
}
