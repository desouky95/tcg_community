import { ArrowUpRight, Layers } from "lucide-react";
import { cn } from "../../../lib/cn";
import { defaultChecklistLabels, type CatalogueChecklist, type ChecklistLabels, type LinkComponent } from "../types";

const chip = "rounded-sm bg-background/90 px-1.5 py-0.5 font-mono text-utility uppercase text-wax-ink";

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
    <div className="group focus-ring relative flex h-full flex-col overflow-hidden rounded-lg border border-wax-line bg-card text-card-foreground hover:border-wax-red hover:shadow-lifted motion-safe:transition motion-safe:hover:-translate-y-1">
      {/* Fixed 3:4 frame so tiles with and without a cover share one height and nothing shifts while images load. */}
      <div className="relative aspect-3/4 overflow-hidden border-b border-wax-line bg-wax-input">
        {checklist.coverImageUrl ? (
          <img
            src={checklist.coverImageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-standard motion-safe:group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Layers className={cn("text-wax-red", compact ? "size-7" : "size-9")} aria-hidden="true" />
          </div>
        )}
        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-2">
          {checklist.year ? <span className={chip}>{checklist.year}</span> : <span />}
          <span className={cn(chip, "truncate")}>{checklist.type === "sticker" ? labels.stickerSet : labels.cardSet}</span>
        </div>
      </div>
      <div className={cn("flex flex-1 flex-col", compact ? "p-3 md:p-3.5" : "p-5")}>
        <div className="flex-1 pb-3">
          <h3 className={cn("font-display font-bold leading-tight tracking-[-0.01em] [text-wrap:balance]", compact ? "text-base [overflow-wrap:anywhere] md:text-lg" : "text-2xl")}>
            <bdi>{checklist.name}</bdi>
          </h3>
          {description && (
            <p className={cn("text-sm text-wax-muted", compact ? "mt-1.5 line-clamp-2" : "mt-3")}><bdi>{description}</bdi></p>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-wax-line pt-3 font-mono text-utility uppercase text-wax-muted">
          <span>
            <strong className="text-wax-ink">
              {checklist.totalCards ?? checklist.cardsCount ?? 0}
            </strong>{" "}
            {labels.cards}
          </span>
          <ArrowUpRight className="size-4 text-wax-red rtl:-scale-x-100" aria-hidden="true" />
        </div>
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
