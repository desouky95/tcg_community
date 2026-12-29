"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@tcg/ui-web/components/primitives/button";

const COOKIE = "cookie_notice";

// Copy mirrors docs/legal/policies/*/cookie-policy.md: necessary cookies only, so no preference choices.
const copy = {
  en: {
    title: "Cookies",
    body: "We only use the cookies needed to keep you signed in, protect your account and hold your cart between visits.",
    policy: "Read the cookie policy",
    accept: "Accept cookies",
  },
  ar: {
    title: "ملفات تعريف الارتباط",
    body: "نستخدم فقط ملفات تعريف الارتباط اللازمة لإبقائك مسجّلًا للدخول وحماية حسابك والاحتفاظ بسلة التسوق بين الزيارات.",
    policy: "اقرأ سياسة ملفات تعريف الارتباط",
    accept: "قبول ملفات تعريف الارتباط",
  },
};

/** Rendered only when the server saw no `cookie_notice` cookie. */
export function CookieNotice({ initialLocale }: { initialLocale: "en" | "ar" }) {
  const [locale, setLocale] = useState<"en" | "ar" | null>(initialLocale);

  useEffect(() => {
    // Blog URLs set <html lang> from the path in the root layout's inline script; the server only sees the cookie.
    setLocale(document.documentElement.lang === "ar" ? "ar" : "en");
  }, []);

  if (!locale) return null;
  const t = copy[locale];

  function accept() {
    document.cookie = `${COOKIE}=accepted; Max-Age=31536000; Path=/; SameSite=Lax`;
    setLocale(null);
  }

  return (
    <section
      aria-labelledby="cookie-notice-title"
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="fixed inset-x-4 bottom-4 z-50 max-md:[body:has([data-tab-bar])_&]:bottom-[calc(5rem+env(safe-area-inset-bottom))] flex flex-col gap-4 rounded-xl bg-primary-500 p-5 text-paper-50 shadow-pop transition duration-500 ease-standard starting:translate-y-6 starting:opacity-0 motion-reduce:transition-none sm:inset-x-auto sm:end-6 sm:bottom-6 sm:w-full sm:max-w-md"
    >
      <div className="flex flex-col gap-1.5">
        <p
          id="cookie-notice-title"
          className="font-display text-base font-semibold leading-tight"
        >
          {t.title}
        </p>
        <p className="text-sm leading-normal text-primary-100">
          {t.body}{" "}
          <Link
            href={`/cookie-policy?lang=${locale}`}
            prefetch={false}
            className="rounded-sm font-semibold text-paper-50 underline decoration-signature-lime-500 decoration-2 underline-offset-4 hover:decoration-paper-50 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-signature-lime-500"
          >
            {t.policy}
          </Link>
        </p>
      </div>
      <Button
        type="button"
        tone="accent"
        onClick={accept}
        className="w-full sm:w-auto sm:self-end"
      >
        {t.accept}
      </Button>
    </section>
  );
}
