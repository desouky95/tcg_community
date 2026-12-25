"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useCallback, useEffect, useState, type ReactNode } from "react";

export type RailProps = {
  label: string;
  children: ReactNode;
  /** Width of one slide, e.g. `flex-[0_0_clamp(150px,15vw,200px)]`. */
  slideClassName: string;
  /** Space between slides; keep it in step with any width math in slideClassName. */
  gapClassName?: string;
  dark?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  /** Joins a slide's position for screen readers: "3 of 12". */
  ofLabel?: string;
};

/** Embla carousel with prev/next controls that appear only when slides overflow. Follows the text direction around it (RTL). */
export function Rail({ label, children, slideClassName, gapClassName = "gap-4", dark = false, previousLabel = "Previous", nextLabel = "Next", ofLabel = "of" }: RailProps) {
  const [direction, setDirection] = useState<"ltr" | "rtl">("ltr");
  const [viewportRef, embla] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    direction,
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
  });
  const [can, setCan] = useState({ prev: false, next: false });
  const update = useCallback(() => {
    if (embla) setCan({ prev: embla.canScrollPrev(), next: embla.canScrollNext() });
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    // Sections set their own `dir`, so read it here: the document has none.
    setDirection(getComputedStyle(embla.rootNode()).direction === "rtl" ? "rtl" : "ltr");
    update();
    embla.on("select", update).on("reInit", update).on("resize", update);
    return () => {
      embla.off("select", update).off("reInit", update).off("resize", update);
    };
  }, [embla, update]);

  // Controls sit on the start side: the floating WhatsApp button owns the bottom end corner.
  const button = `focus-ring grid size-11 place-items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
    dark ? "border-paper-50/40 text-paper-50 hover:bg-paper-50/10" : "border-primary-500/30 text-brand-ink hover:bg-primary-500/5"
  }`;

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="overflow-hidden" ref={viewportRef}>
        <div className={`flex [touch-action:pan-y_pinch-zoom] ${gapClassName}`}>
          {Children.map(children, (child, index) => (
            <div role="group" aria-roledescription="slide" aria-label={`${index + 1} ${ofLabel} ${Children.count(children)}`} className={`min-w-0 ${slideClassName}`}>{child}</div>
          ))}
        </div>
      </div>
      {(can.prev || can.next) && (
        <div className="mt-6 flex justify-start gap-3">
          <button type="button" className={button} aria-label={previousLabel} disabled={!can.prev} onClick={() => embla?.scrollPrev()}>
            <ChevronLeft aria-hidden="true" className="size-5 rtl:rotate-180" />
          </button>
          <button type="button" className={button} aria-label={nextLabel} disabled={!can.next} onClick={() => embla?.scrollNext()}>
            <ChevronRight aria-hidden="true" className="size-5 rtl:rotate-180" />
          </button>
        </div>
      )}
    </div>
  );
}
