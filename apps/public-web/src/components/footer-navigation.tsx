import { CalendarDays, ChevronRight, RotateCcw, Truck } from "lucide-react";
import Link from "next/link";
import { publishedLegalSlugs, type LegalLocale, type LegalSlug } from "../lib/legal/publication";
import { LegalLinks } from "./legal-links";

const orderHelp = [
  { slug: "shipping-and-delivery-policy", label: "Shipping & delivery", arabic: "الشحن والتوصيل", Icon: Truck },
  { slug: "refund-and-return-policy", label: "Returns & refunds", arabic: "الاسترجاع والاسترداد", Icon: RotateCcw },
  { slug: "pre-order-policy", label: "Pre-orders", arabic: "الطلب المسبق", Icon: CalendarDays },
] satisfies { slug: LegalSlug; label: string; arabic: string; Icon: typeof Truck }[];

const footerGroups = [
  {
    title: "Shop",
    arabic: "المتجر",
    links: [{ href: "/shop", label: "Shop all cards", arabic: "تسوّق جميع البطاقات" }],
  },
  {
    title: "Explore",
    arabic: "استكشف",
    links: [
      { href: "/blog", label: "Blog", arabic: "المدونة" },
      { href: "/collector-disk", label: "Collector Disk", arabic: "كولكتور ديسك" },
    ],
  },
];

export function FooterNavigation({ locale }: { locale: LegalLocale }) {
  const arabic = locale === "ar";

  return (
    <nav aria-label={arabic ? "التنقّل في تذييل الصفحة" : "Footer navigation"} className="grid grid-cols-2 gap-5 sm:gap-10">
      {footerGroups.map(({ title, arabic: arabicTitle, links }) => (
        <div key={title}>
          <h2 className="mb-1 font-display text-base font-semibold">{arabic ? arabicTitle : title}</h2>
          <ul>
            {links.map(({ href, label, arabic: arabicLabel }) => (
              <li key={href}>
                <Link href={href} prefetch={false} className="inline-flex min-h-11 items-center py-2">
                  {arabic ? arabicLabel : label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function FooterOrderHelp({ locale }: { locale: LegalLocale }) {
  const arabic = locale === "ar";
  const published = publishedLegalSlugs();
  const links = orderHelp.filter(({ slug }) => published.includes(slug));
  if (!links.length) return null;

  return (
    <nav aria-label={arabic ? "المساعدة في الطلبات" : "Order help"} className="border-b-4 border-wax-gold bg-wax-paper px-gutter">
      <ul className="mx-auto flex max-w-360 flex-col divide-y divide-(--wax-navy)/15 md:flex-row md:divide-x md:divide-y-0 md:py-4">
        {links.map(({ slug, label, arabic: arabicLabel, Icon }) => (
          <li key={slug} className="min-w-0 flex-1">
            <Link
              href={`/${slug}?lang=${locale}`}
              prefetch={false}
              className="flex min-h-12 items-center gap-3 py-3 font-semibold text-discovery-600 underline underline-offset-4 hover:text-(--wax-navy) focus-visible:text-(--wax-navy) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-discovery-600 md:justify-center md:px-3"
            >
              <Icon aria-hidden="true" className="size-5 shrink-0 text-(--wax-navy)" />
              <span>{arabic ? arabicLabel : label}</span>
              <ChevronRight aria-hidden="true" className="ms-auto size-4 shrink-0 text-(--wax-navy) md:hidden rtl:rotate-180" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function FooterLegalLinks({ locale }: { locale: LegalLocale }) {
  const slugs = publishedLegalSlugs().filter((slug) => !orderHelp.some((link) => link.slug === slug));

  return <LegalLinks compact locale={locale} slugs={slugs} className="flex flex-wrap gap-x-5" />;
}
