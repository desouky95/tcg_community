import Link from "next/link";
import { publishedLegalSlugs, type LegalLocale, type LegalSlug } from "../lib/legal/publication";

const labels: Record<LegalSlug, string> = {
  "privacy-policy": "Privacy policy",
  "terms-and-conditions": "Terms and conditions",
  "cookie-policy": "Cookie policy",
  "refund-and-return-policy": "Refund and return policy",
  "shipping-and-delivery-policy": "Shipping and delivery policy",
  "pre-order-policy": "Pre-order policy",
  "account-deletion-policy": "Account deletion policy",
  "acceptable-use-policy": "Acceptable use policy",
  "community-guidelines": "Community guidelines",
};

const arabicLabels: Record<LegalSlug, string> = {
  "privacy-policy": "سياسة الخصوصية",
  "terms-and-conditions": "الشروط والأحكام",
  "cookie-policy": "سياسة ملفات تعريف الارتباط",
  "refund-and-return-policy": "سياسة الاسترجاع والاسترداد",
  "shipping-and-delivery-policy": "سياسة الشحن والتوصيل",
  "pre-order-policy": "سياسة الطلب المسبق",
  "account-deletion-policy": "سياسة حذف الحساب",
  "acceptable-use-policy": "سياسة الاستخدام المقبول",
  "community-guidelines": "إرشادات المجتمع",
};

const compactLabels: Record<LegalSlug, [string, string]> = {
  "privacy-policy": ["Privacy", "الخصوصية"],
  "terms-and-conditions": ["Terms", "الشروط والأحكام"],
  "cookie-policy": ["Cookies", "ملفات تعريف الارتباط"],
  "refund-and-return-policy": ["Returns & refunds", "الاسترجاع والاسترداد"],
  "shipping-and-delivery-policy": ["Shipping", "الشحن والتوصيل"],
  "pre-order-policy": ["Pre-orders", "الطلب المسبق"],
  "account-deletion-policy": ["Account deletion", "حذف الحساب"],
  "acceptable-use-policy": ["Acceptable use", "الاستخدام المقبول"],
  "community-guidelines": ["Community guidelines", "إرشادات المجتمع"],
};

export function LegalLinks({
  slugs,
  className,
  locale,
  compact = false,
}: {
  slugs?: LegalSlug[];
  className?: string;
  locale?: LegalLocale;
  compact?: boolean;
}) {
  const published = publishedLegalSlugs();
  const selected = slugs
    ? slugs.filter((slug) => published.includes(slug))
    : published;
  if (!selected.length) return null;
  return (
    <nav aria-label={locale === "ar" ? "الوثائق القانونية" : "Legal documents"} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={className}>
      {selected.map((slug) => (
        <Link
          key={slug}
          href={`/${slug}${locale ? `?lang=${locale}` : ""}`}
          prefetch={false}
          className={compact
            ? "inline-flex min-h-11 items-center rounded-sm py-2.5 text-xs font-medium leading-relaxed underline-offset-[5px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-wax-gold"
            : "inline-flex min-h-11 items-center py-2 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"}
        >
          {compact ? compactLabels[slug][locale === "ar" ? 1 : 0] : locale === "ar" ? arabicLabels[slug] : labels[slug]}
        </Link>
      ))}
    </nav>
  );
}
