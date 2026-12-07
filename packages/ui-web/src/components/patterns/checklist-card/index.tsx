import { ArrowUpRight, Layers } from "lucide-react";
import { cn } from "../../../lib/cn";
import { defaultChecklistLabels, type CatalogueChecklist, type ChecklistLabels, type LinkComponent } from "../types";

export function ChecklistCard({
  checklist,
  href,
  Link,
  className,
  compact = false,
  labels = defaultChecklistLabels,
}: {
  checklist: CatalogueChecklist;
  href: string;
  Link?: LinkComponent;
  className?: string;
  /** Denser tile for wide catalogue grids. */
  compact?: boolean;
  labels?: ChecklistLabels;
}) {
  const description =
    [checklist.category?.name, checklist.subcategory?.name].filter(Boolean).join(" · ") || undefined;
  const content = (
    <div className={cn("focus-ring h-full flex flex-col rounded-lg border border-wax-line bg-card text-card-foreground", compact ? "min-h-44 p-3.5 md:p-4" : "min-h-60 p-5", "hover:border-wax-red hover:shadow-lifted motion-safe:transition motion-safe:hover:-translate-y-1 relative")}>
      <div className="flex items-center justify-between gap-3 font-mono text-utility uppercase text-wax-muted">
        {checklist.year && <span>{checklist.year}</span>}
        <span>{checklist.type === "sticker" ? labels.stickerSet : labels.cardSet}</span>
      </div>
      <div className={cn("flex-1", compact ? "py-4" : "py-8")}>
        <Layers className={cn("text-wax-red", compact ? "mb-3 size-5" : "mb-4 size-6")} aria-hidden="true" />
        <h3 className={cn("font-display font-bold leading-tight tracking-[-0.01em] [text-wrap:balance]", compact ? "text-base [overflow-wrap:anywhere] md:text-lg" : "text-2xl")}>
          <bdi>{checklist.name}</bdi>
        </h3>
        {description && (
          <p className={cn("text-sm text-wax-muted", compact ? "mt-2 line-clamp-2" : "mt-3")}><bdi>{description}</bdi></p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-wax-line pt-3.5 font-mono text-utility uppercase text-wax-muted">
        <span>
          <strong className="text-wax-ink">
            {checklist.totalCards ?? checklist.cardsCount ?? 0}
          </strong>{" "}
          {labels.cards}
        </span>
        <ArrowUpRight className="size-4 text-wax-red rtl:-scale-x-100" aria-hidden="true" />
      </div>
    </div>
  );
  const linkClass = cn("h-full rounded-lg bg-card", className);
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
