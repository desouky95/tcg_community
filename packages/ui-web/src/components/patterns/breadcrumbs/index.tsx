import { ChevronRight } from "lucide-react";
import { Fragment } from "react";
import { cn } from "../../../lib/cn";
import { NativeLink } from "../native-link";
import type { LinkComponent } from "../types";

export type BreadcrumbItem = { label: string; href?: string };

export type BreadcrumbsProps = {
  /** Root first; the last item is the current page and is never linked. */
  items: BreadcrumbItem[];
  /** Absolute site origin. When set, a schema.org BreadcrumbList JSON-LD script is rendered too. */
  origin?: string;
  Link?: LinkComponent;
  className?: string;
};

export function Breadcrumbs({ items, origin, Link = NativeLink, className }: BreadcrumbsProps) {
  const last = items.length - 1;
  // Below `sm`, show the root, the parent and the current page; the rest stay for screen readers behind "…".
  const collapsed = (index: number) => index > 0 && index < last - 1;
  const jsonLd = origin && {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href && index < last ? { item: new URL(item.href, origin).toString() } : {}),
    })),
  };
  return (
    <nav aria-label="Breadcrumb" className={cn("text-sm text-brand-ink-muted", className)}>
      <ol className="flex min-w-0 items-center">
        {items.map((item, index) => (
          <Fragment key={`${index}-${item.label}`}>
            {index === 1 && last > 2 && (
              <li aria-hidden="true" className="flex shrink-0 items-center sm:hidden">
                <span className="px-1">…</span>
                <ChevronRight className="mx-1 size-3.5 shrink-0 rtl:rotate-180" />
              </li>
            )}
            <li
              className={cn(
                "flex min-w-0 items-center",
                index < last && "shrink-0",
                // Hidden crumbs reappear while focused, so keyboard focus is never invisible.
                collapsed(index) && "max-sm:sr-only max-sm:focus-within:not-sr-only",
              )}
            >
              {index === last || !item.href ? (
                <span
                  aria-current={index === last ? "page" : undefined}
                  className={cn("truncate py-3", index === last && "font-semibold text-brand-ink")}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="focus-ring inline-block max-w-[10rem] truncate py-3 hover:text-brand-ink hover:underline underline-offset-4 sm:max-w-none"
                >
                  {item.label}
                </Link>
              )}
              {index < last && <ChevronRight aria-hidden="true" className="mx-1 size-3.5 shrink-0 rtl:rotate-180" />}
            </li>
          </Fragment>
        ))}
      </ol>
      {jsonLd && (
        <script
          type="application/ld+json"
          // Escape "<" so names cannot close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}
    </nav>
  );
}
