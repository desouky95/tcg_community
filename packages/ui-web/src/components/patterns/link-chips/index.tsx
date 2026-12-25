import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../../../lib/cn";
import { Button } from "../../primitives/button";
import { NativeLink } from "../native-link";
import type { LinkComponent } from "../types";

export type LinkChipsProps = Omit<ComponentPropsWithoutRef<"nav">, "children"> & {
  /** Names the navigation for screen readers. */
  label: string;
  items: readonly { label: string; href: string }[];
  Link?: LinkComponent;
};

/** Row of navigation chips: one swipeable line on phones, wrapping from `sm` up. Renders nothing without items. */
export function LinkChips({ label, items, Link = NativeLink, className, ...props }: LinkChipsProps) {
  if (!items.length) return null;
  return (
    <nav {...props} aria-label={label} className={cn("-mx-gutter sm:mx-0", className)}>
      {/* The vertical padding keeps focus rings inside the scroll area. */}
      <ul role="list" className="flex scroll-px-gutter gap-2 overflow-x-auto px-gutter py-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0">
        {items.map((item) => (
          <li key={item.href} className="shrink-0 sm:max-w-full sm:shrink">
            <Button asChild variant="outline" tone="primary" size="sm" className="rounded-full border-wax-line bg-card px-4 whitespace-nowrap sm:whitespace-normal">
              <Link href={item.href}>{item.label}</Link>
            </Button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
