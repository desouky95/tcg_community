import { CalendarDays, ChevronRight, RotateCcw, Truck } from "lucide-react";
import Link from "next/link";
import { siFacebook, siInstagram, siTiktok, siX, siYoutube } from "simple-icons";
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
    links: [
      { href: "/shop", label: "Shop all cards", arabic: "تسوّق جميع البطاقات" },
      { href: "/track", label: "Track your order", arabic: "تتبّع طلبك" },
    ],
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

const aboutLink = { href: "/pages/about-us", label: "About us", arabic: "من نحن" };

type SocialNetwork = "facebook" | "instagram" | "tiktok" | "youtube" | "x";
type SupportContact = { phone: string | null; email: string | null; social?: Partial<Record<SocialNetwork, string | null>> };

const socialIcons = { facebook: siFacebook, instagram: siInstagram, tiktok: siTiktok, youtube: siYoutube, x: siX };

export function FooterSocialLinks({ locale, social = {} }: { locale: LegalLocale; social?: SupportContact["social"] }) {
  const arabic = locale === "ar";
  const links = (Object.keys(socialIcons) as SocialNetwork[]).flatMap((network) => {
    const href = social[network];
    return href ? [{ href, icon: socialIcons[network] }] : [];
  });
  if (!links.length) return null;

  return (
    <ul aria-label={arabic ? "تابعنا" : "Follow us"} className="-mx-3 flex flex-wrap items-center">
      {links.map(({ href, icon }) => (
        <li key={icon.slug}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={arabic ? `نيكست بول على ${icon.title} (تفتح في نافذة جديدة)` : `Next Pull on ${icon.title} (opens in a new tab)`}
            className="grid size-11 place-items-center rounded-sm transition-colors duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wax-gold"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
              <path d={icon.path} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** `about` shows the About us link; pass it only when that CMS page is published. */
export function FooterNavigation({ locale, support, about }: { locale: LegalLocale; support: SupportContact; about: boolean }) {
  const arabic = locale === "ar";
  const contacts = [
    support.phone && { href: `tel:${support.phone.replace(/[^\d+]/g, "")}`, value: support.phone },
    support.email && { href: `mailto:${support.email}`, value: support.email },
  ].filter((contact) => !!contact);

  return (
    <nav aria-label={arabic ? "التنقّل في تذييل الصفحة" : "Footer navigation"} className="grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-10">
      {footerGroups.map(({ title, arabic: arabicTitle, links }) => (
        <div key={title}>
          <h2 className="mb-1 font-display text-base font-semibold">{arabic ? arabicTitle : title}</h2>
          <ul>
            {(about && title === "Explore" ? [...links, aboutLink] : links).map(({ href, label, arabic: arabicLabel }) => (
              <li key={href}>
                <Link href={href} prefetch={false} className="inline-flex min-h-11 items-center py-2">
                  {arabic ? arabicLabel : label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {contacts.length > 0 && (
        <div className="min-w-0">
          <h2 className="mb-1 font-display text-base font-semibold">{arabic ? "الدعم" : "Support"}</h2>
          <ul>
            {contacts.map(({ href, value }) => (
              <li key={href}>
                <a href={href} dir="ltr" className="inline-flex min-h-11 max-w-full items-center py-2 [overflow-wrap:anywhere]">
                  {value}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
}

export function FooterOrderHelp({ locale }: { locale: LegalLocale }) {
  const arabic = locale === "ar";
  const published = publishedLegalSlugs();
  const links = orderHelp.filter(({ slug }) => published.includes(slug));
  if (!links.length) return null;

  return (
    <nav aria-label={arabic ? "المساعدة في الطلبات" : "Order help"} className="border-b-4 border-wax-gold bg-background px-gutter">
      <ul className="mx-auto flex max-w-360 flex-col divide-y divide-brand-ink/15 md:flex-row md:divide-x md:divide-y-0 md:py-4">
        {links.map(({ slug, label, arabic: arabicLabel, Icon }) => (
          <li key={slug} className="min-w-0 flex-1">
            <Link
              href={`/${slug}?lang=${locale}`}
              prefetch={false}
              className="flex min-h-12 items-center gap-3 py-3 font-semibold text-discovery-600 underline underline-offset-4 hover:text-brand-ink focus-visible:text-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-discovery-600 md:justify-center md:px-3"
            >
              <Icon aria-hidden="true" className="size-5 shrink-0 text-brand-ink" />
              <span>{arabic ? arabicLabel : label}</span>
              <ChevronRight aria-hidden="true" className="ms-auto size-4 shrink-0 text-brand-ink md:hidden rtl:rotate-180" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Order-help policies stay in the compact list unless the order-help band already shows them.
export function FooterLegalLinks({ locale, withoutOrderHelp = false }: { locale: LegalLocale; withoutOrderHelp?: boolean }) {
  const slugs = publishedLegalSlugs().filter((slug) => !withoutOrderHelp || !orderHelp.some((link) => link.slug === slug));

  return <LegalLinks compact locale={locale} slugs={slugs} className="flex flex-wrap gap-x-5" />;
}
