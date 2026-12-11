"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useCallback, useEffect, useState, type ReactNode } from "react";

/** One row of product cards: 2 visible on phones, 4 from lg. Drags/scrolls when there are more than fit. */
export function ProductCarousel({ label, children, dark = false }: { label: string; children: ReactNode; dark?: boolean }) {
  const [viewportRef, embla] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    direction: typeof document !== "undefined" && document.dir === "rtl" ? "rtl" : "ltr",
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
  });
  const [can, setCan] = useState({ prev: false, next: false });
  const update = useCallback(() => {
    if (embla) setCan({ prev: embla.canScrollPrev(), next: embla.canScrollNext() });
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    update();
    embla.on("select", update).on("reInit", update).on("resize", update);
    return () => {
      embla.off("select", update).off("reInit", update).off("resize", update);
    };
  }, [embla, update]);

  const button = `focus-ring grid size-11 place-items-center rounded-full border disabled:cursor-not-allowed disabled:opacity-35 ${
    dark ? "border-paper-50/40 text-paper-50 hover:bg-paper-50/10" : "border-primary-500/30 text-primary-500 hover:bg-primary-500/5"
  }`;

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="overflow-hidden" ref={viewportRef}>
        <div className="flex gap-4 [touch-action:pan-y_pinch-zoom] sm:gap-6">
          {Children.map(children, (child) => (
            <div className="min-w-0 flex-[0_0_calc((100%-1rem)/2)] sm:flex-[0_0_calc((100%-1.5rem)/2)] lg:flex-[0_0_calc((100%-4.5rem)/4)]">
              {child}
            </div>
          ))}
        </div>
      </div>
      {(can.prev || can.next) && (
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className={button} aria-label="Previous products" disabled={!can.prev} onClick={() => embla?.scrollPrev()}>
            <ChevronLeft aria-hidden="true" className="size-5 rtl:rotate-180" />
          </button>
          <button type="button" className={button} aria-label="Next products" disabled={!can.next} onClick={() => embla?.scrollNext()}>
            <ChevronRight aria-hidden="true" className="size-5 rtl:rotate-180" />
          </button>
        </div>
      )}
    </div>
  );
}
