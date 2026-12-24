"use client";

import NextLink from "next/link";
import type { ReactNode } from "react";
import { cn } from "../../../lib/cn";

export type MobileTabProps = {
  icon: ReactNode;
  label: string;
  /** Count shown on the icon; 0 hides the badge. */
  badge?: number;
  active?: boolean;
  href: string;
};

/** One phone tab: icon over label, lime pill on the active tab. */
export function MobileTab({ icon, label, badge = 0, active = false, href }: MobileTabProps) {
  return (
    <NextLink
      href={href}
      aria-current={active ? "page" : undefined}
      data-active={active || undefined}
      className="group focus-ring flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md text-[0.6875rem] leading-none font-semibold text-brand-ink-muted data-active:text-brand-ink"
    >
      <span className="relative grid h-7 w-14 place-items-center rounded-full text-current transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-data-active:bg-signature-lime-500 group-data-active:text-primary-700 motion-reduce:transition-none [&>svg]:size-5">
        {icon}
        {badge > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 end-2 grid min-h-4.5 min-w-4.5 place-items-center rounded-full bg-primary-700 px-1 text-[0.625rem] font-bold text-wax-paper tabular-nums ring-2 ring-background"
          >
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </span>
      <span className="max-w-full truncate px-0.5">{label}</span>
      {/* Stays mounted so count changes are announced. */}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {badge > 0 ? `, ${badge}` : ""}
      </span>
    </NextLink>
  );
}

/** Fixed thumb-zone navigation for phones; hidden from md up and while a page dock owns the bottom edge. */
export function MobileTabBar({ label, dir, children }: { label: string; dir?: "ltr" | "rtl"; children: ReactNode }) {
  return (
    <nav
      data-tab-bar
      aria-label={label}
      dir={dir}
      className={cn(
        // z-50: page chrome level (header, WhatsApp); card overlays use z-40, dialogs z-51 still cover it.
        "fixed inset-x-0 bottom-0 z-50 border-t border-wax-line bg-background pb-[env(safe-area-inset-bottom)] font-brand text-foreground md:hidden",
        "shadow-[0_-8px_24px_-16px_rgb(16_27_45/0.35)] dark:shadow-[0_-8px_24px_-16px_rgb(2_6_14/0.7)]",
        "[body:has([data-selection-dock])_&]:hidden",
      )}
    >
      <div className="mx-auto flex h-16 max-w-md items-stretch px-1 py-1.5">{children}</div>
    </nav>
  );
}
