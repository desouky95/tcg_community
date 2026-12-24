"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "../../../lib/cn";

/** Key read by the inline pre-paint script in the app's root layout. */
export const themeStorageKey = "theme";

export type ThemeToggleProps = {
  darkLabel?: string;
  lightLabel?: string;
  className?: string;
};

/** Stateless: icon and label follow the `.dark` class, so server and client markup match. */
export function ThemeToggle({ darkLabel = "Switch to dark theme", lightLabel = "Switch to light theme", className }: ThemeToggleProps) {
  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const apply = () => {
      const dark = root.classList.toggle("dark");
      try {
        localStorage.setItem(themeStorageKey, dark ? "dark" : "light");
      } catch {}
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    // The new theme spreads out from the button until it covers the farthest corner.
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.toggleAttribute("data-theme-switch", true);
    const transition = document.startViewTransition(apply);
    transition.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 500, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => {});
    transition.finished.finally(() => root.removeAttribute("data-theme-switch"));
  };
  return (
    <button type="button" onClick={toggle} className={cn("focus-ring grid size-11 place-items-center rounded-md text-brand-ink", className)}>
      <Moon aria-hidden="true" className="size-5 dark:hidden" />
      <Sun aria-hidden="true" className="hidden size-5 dark:block" />
      <span className="sr-only dark:hidden">{darkLabel}</span>
      <span className="sr-only hidden dark:block">{lightLabel}</span>
    </button>
  );
}
