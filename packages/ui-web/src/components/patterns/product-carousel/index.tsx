"use client";

import type { ReactNode } from "react";
import { Rail, type RailProps } from "../rail";

/** One row of product cards: 2 visible on phones, 4 from lg. Drags/scrolls when there are more than fit. */
export function ProductCarousel({ label, children, dark = false, previousLabel = "Previous products", nextLabel = "Next products", ofLabel }: Pick<RailProps, "label" | "dark" | "previousLabel" | "nextLabel" | "ofLabel"> & { children: ReactNode }) {
  return (
    <Rail
      label={label}
      dark={dark}
      gapClassName="gap-4 sm:gap-6"
      slideClassName="flex-[0_0_calc((100%-1rem)/2)] sm:flex-[0_0_calc((100%-1.5rem)/2)] lg:flex-[0_0_calc((100%-4.5rem)/4)]"
      previousLabel={previousLabel}
      nextLabel={nextLabel}
      ofLabel={ofLabel}
    >
      {children}
    </Rail>
  );
}
