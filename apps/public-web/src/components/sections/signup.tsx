import { SignupForm } from "./signup-form";
import { SectionFrame, pick, type SectionContext, type SectionOf } from "./shared";
import { alertsEnabled } from "../../lib/sections/alert-actions";

type Props = { section: SectionOf<"section.form">; ctx: SectionContext };

/** Ties a signup to the page it was made on, so "tell me when this set lands" knows which set. */
function scopeOf(ctx: SectionContext): { kind: "none" | "collection" | "product"; id?: string } {
  if (ctx.page.kind === "collection") return { kind: "collection", id: ctx.page.id };
  if (ctx.page.kind === "product") return { kind: "product", id: ctx.page.id };
  return { kind: "none" };
}

/** The box alone; the FAQ places it in its left column, other pages wrap it in a section. Hidden until signups are switched on. */
export async function SignupBox({ section, ctx }: Props) {
  if (!(await alertsEnabled())) return null;
  const ar = ctx.locale === "ar";
  return (
    <SignupForm
      listKey={section.listKey}
      scope={scopeOf(ctx)}
      locale={ctx.locale}
      title={pick(ctx.locale, section.header?.headingEn, section.header?.headingAr) || (ar ? "لا تفوّت أي إصدار" : "Never miss a drop")}
      body={pick(ctx.locale, section.bodyEn, section.bodyAr) || undefined}
      button={pick(ctx.locale, section.buttonEn, section.buttonAr) || (ar ? "نبّهني" : "Notify me")}
    />
  );
}

export async function Signup({ section, ctx }: Props) {
  if (!(await alertsEnabled())) return null;
  return (
    <SectionFrame header={{ ...section.header, headingEn: undefined, headingAr: undefined }} ctx={ctx} bare label={pick(ctx.locale, section.header?.headingEn, section.header?.headingAr) || undefined}>
      <div className="mx-auto max-w-xl"><SignupBox section={section} ctx={ctx} /></div>
    </SectionFrame>
  );
}
