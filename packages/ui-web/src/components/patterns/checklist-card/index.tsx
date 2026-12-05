import { ArrowUpRight, Layers } from "lucide-react";
import { cn } from "../../../lib/cn";
import type { CatalogueChecklist, LinkComponent } from "../types";

export function ChecklistCard({
  checklist,
  href,
  Link,
  className,
  compact = false,
}: {
  checklist: CatalogueChecklist;
  href: string;
  Link?: LinkComponent;
  className?: string;
  /** Denser tile for wide catalogue grids. */
  compact?: boolean;
}) {
  const description =
    checklist.category?.name || checklist.subcategory?.name
      ? [checklist.category?.name, checklist.subcategory?.name]
          .filter(Boolean)
          .join(" · ")
      : checklist.categoryId
        ? `Category #${checklist.categoryId}`
        : undefined;
  const content = (
    <div className={cn("focus-ring h-full flex flex-col border border-wax-line bg-card text-card-foreground", compact ? "min-h-44 p-3.5 md:p-4" : "min-h-60 p-5", "hover:border-wax-red hover:shadow-lifted motion-safe:transition motion-safe:hover:-translate-y-1 relative")}>
      <div className="flex items-center justify-between gap-3 font-mono text-utility uppercase text-wax-muted">
        {checklist.year && <span>{checklist.year}</span>}
        <span>{checklist.type === "sticker" ? "Sticker set" : "Card set"}</span>
      </div>
      <div className={compact ? "my-auto py-4" : "my-auto py-8"}>
        <Layers className={cn("text-wax-red", compact ? "mb-3 size-5" : "mb-4 size-6")} aria-hidden="true" />
        <h3 className={cn("font-display font-extrabold uppercase leading-tight [text-wrap:balance]", compact ? "text-base [overflow-wrap:anywhere] md:text-lg" : "text-2xl")}>
          <bdi>{checklist.name}</bdi>
        </h3>
        {description && (
          <p className={cn("text-sm text-wax-muted", compact ? "mt-2 line-clamp-2" : "mt-3")}>{description}</p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-wax-line pt-3.5 font-mono text-utility uppercase text-wax-muted">
        <span>
          <strong className="text-wax-ink">
            {checklist.totalCards ?? checklist.cardsCount ?? 0}
          </strong>{" "}
          cards
        </span>
        <ArrowUpRight className="size-4 text-wax-red rtl:-scale-x-100" aria-hidden="true" />
      </div>
    </div>
  );
  const linkClass = cn("h-full bg-card", className);
  return Link ? (
    <Link href={href} to={href} className={linkClass}>
      {content}
    </Link>
  ) : (
    <a href={href} className={linkClass}>
      {content}
    </a>
  );
}
