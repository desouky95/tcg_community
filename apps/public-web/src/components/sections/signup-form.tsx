"use client";

import { Button } from "@tcg/ui-web/components/primitives/button";
import { Input } from "@tcg/ui-web/components/primitives/input";
import { useActionState, useId } from "react";
import { subscribeToAlerts, type AlertFormState } from "../../lib/sections/alert-actions";

type Props = {
  listKey: string;
  scope: { kind: "none" | "collection" | "product"; id?: string };
  locale: "en" | "ar";
  title: string;
  body?: string;
  button: string;
};

const messages = {
  en: { done: "You're on the list. We'll email you when it lands.", invalid: "Enter a valid email address.", rate: "Please wait a few seconds and try again.", failed: "We couldn't save that right now. Please try again.", email: "Email address" },
  ar: { done: "تم تسجيلك. هنراسلك أول ما ينزل.", invalid: "اكتب بريدًا إلكترونيًا صحيحًا.", rate: "استنى ثواني وجرّب تاني.", failed: "مقدرناش نحفظ دلوقتي. جرّب تاني.", email: "البريد الإلكتروني" },
} as const;

/** "Never miss a drop": the navy box from the mockup. Errors name the problem and the way out. */
export function SignupForm({ listKey, scope, locale, title, body, button }: Props) {
  const [state, action, pending] = useActionState<AlertFormState, FormData>(subscribeToAlerts, { status: "idle" });
  const id = useId();
  const t = messages[locale];
  const note = state.status === "done" ? t.done : state.status === "error" ? t[state.code] : "";
  return (
    <div className="rounded-xl bg-primary-500 p-7 text-paper-50 dark:bg-surface-sunken">
      <h3 className="font-display text-xl leading-[1.15] font-semibold tracking-[-0.02em]">{title}</h3>
      {body && <p className="mt-2 mb-5 text-[15px] text-paper-50/70">{body}</p>}
      {state.status === "done" ? (
        <p role="status" className="font-display font-semibold text-signature-lime-500">{t.done}</p>
      ) : (
        <form action={action} className="flex gap-2 max-sm:flex-col">
          <input type="hidden" name="listKey" value={listKey} />
          <input type="hidden" name="scopeKind" value={scope.kind} />
          {scope.id && <input type="hidden" name="scopeId" value={scope.id} />}
          <input type="hidden" name="locale" value={locale} />
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" defaultValue="" />
          <label htmlFor={id} className="sr-only">{t.email}</label>
          <Input
            id={id}
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={state.status === "error" && state.code === "invalid"}
            aria-describedby={`${id}-note`}
            className="h-[50px] w-auto min-w-0 flex-1 rounded-lg border-paper-50/15 bg-deep-ink-950 text-[15px] text-paper-50 placeholder:text-paper-50/50"
          />
          <Button type="submit" loading={pending} className="h-[50px] rounded-lg border-signature-lime-500 bg-signature-lime-500 px-5 font-display text-[0.9375rem] font-semibold text-primary-700 hover:brightness-110">
            {button}
          </Button>
        </form>
      )}
      <p id={`${id}-note`} role={state.status === "error" ? "alert" : undefined} className={`mt-2 min-h-5 text-sm ${state.status === "error" ? "text-danger-300" : "text-paper-50/70"}`}>
        {state.status === "error" ? note : ""}
      </p>
    </div>
  );
}
