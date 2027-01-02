"use client";

import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { useEffect } from "react";

const copy = {
  en: { title: "We couldn’t load this page", text: "Something went wrong on our side. Try again in a moment.", retry: "Try again", home: "Go to the homepage" },
  ar: { title: "تعذّر تحميل هذه الصفحة", text: "حدث خطأ من جانبنا. حاول مرة أخرى بعد قليل.", retry: "حاول مرة أخرى", home: "الذهاب إلى الصفحة الرئيسية" },
};

/** Replaces any page that failed to load, such as when the API is down. Next renders it only in the browser. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  const locale = document.documentElement.lang === "ar" ? "ar" : "en";
  const t = copy[locale];
  return (
    <main lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="grid min-h-dvh place-items-center bg-background px-gutter py-section text-foreground">
      <div role="alert" className="grid w-full max-w-lg justify-items-start gap-5">
        <h1 className="font-display text-3xl font-semibold text-balance">{t.title}</h1>
        <p>{t.text}</p>
        <div className="flex flex-wrap items-center gap-5">
          <Button tone="primary" className="dark:border-primary-200" onClick={retry}>{t.retry}</Button>
          {/* A full page load, so nothing from the failed page is kept. */}
          <TextLink href="/">{t.home}</TextLink>
        </div>
      </div>
    </main>
  );
}
