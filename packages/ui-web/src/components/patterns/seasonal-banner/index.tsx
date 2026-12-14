import type { CSSProperties } from "react";
import { cn } from "../../../lib/cn";

export type SeasonalBannerProps = {
  /** Optional one-line announcement under the garland; blank renders the garland alone. */
  message?: string | null;
  dir?: "ltr" | "rtl";
  className?: string;
};

// Garland tile: 112px wide with four bulbs.
const bulb = (x: number, color: string) =>
  [
    `radial-gradient(1px 1.6px at ${x - 1}px 9.6px, rgb(255 255 255 / 0.75) 0 70%, transparent)`,
    `radial-gradient(3.5px 5px at ${x}px 11px, ${color} 0 82%, transparent)`,
    `radial-gradient(10px 10px at ${x}px 11px, color-mix(in srgb, ${color} 38%, transparent), transparent)`,
    `radial-gradient(1px 2px at ${x}px 5.5px, var(--color-primary-300) 0 90%, transparent)`,
  ].join(", ");

// One bulb per layer, each on its own uneven rhythm, so the string never blinks in lockstep.
// The brand has no red; one warm festive bulb is a seasonal-only exception.
const bulbs = [
  { x: 14, color: "var(--color-signature-lime-500)", duration: "2.9s", delay: "-0.4s" },
  { x: 42, color: "var(--color-accent-300)", duration: "3.7s", delay: "-2.1s" },
  { x: 70, color: "#ff5a4e", duration: "4.6s", delay: "-1.3s" },
  { x: 98, color: "var(--color-primary-50)", duration: "5.3s", delay: "-3.4s" },
].map(({ x, color, duration, delay }): CSSProperties => ({
  background: bulb(x, color),
  backgroundSize: "112px 18px",
  animationDuration: duration,
  animationDelay: delay,
}));

const Spark = () => (
  <svg aria-hidden="true" viewBox="0 0 12 12" className="mx-2 inline-block size-3 fill-signature-lime-500 align-[-0.05em]">
    <path d="M6 0c.5 3.3 2.2 5.4 6 6-3.8.6-5.5 2.7-6 6-.5-3.3-2.2-5.4-6-6 3.8-.6 5.5-2.7 6-6Z" />
  </svg>
);

export function SeasonalBanner({ message, dir, className }: SeasonalBannerProps) {
  const text = message?.trim();
  return (
    <div dir={dir} className={cn("relative bg-primary-500 text-primary-50", className)}>
      <div aria-hidden="true" className="relative h-4.5 bg-[linear-gradient(var(--color-primary-300),var(--color-primary-300))] bg-[length:100%_1px] bg-[position:0_4px] bg-no-repeat">
        {bulbs.map((style, i) => (
          <div key={i} className="absolute inset-0 animate-garland-twinkle motion-reduce:animate-none" style={style} />
        ))}
      </div>
      {text ? (
        <p className="px-gutter pt-1 pb-2.5 text-center font-display text-[0.8125rem] leading-snug font-semibold tracking-[0.01em] text-balance">
          <Spark />
          {text}
          <Spark />
        </p>
      ) : null}
    </div>
  );
}
