"use client";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { X } from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";
import {
  activeCount,
  filterQuery,
  withoutFilters,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import type { FilterOption } from "../../../../src/lib/catalog/shop-data.server";
import type { Facets } from "./filter-fields";
import { useListing } from "./listing-filters";

type Chip = { key: string; label: string; next: CollectionFilters };

/** One chip for a single-value filter, none while it is unset. */
const single = (key: string, value: string | undefined, label: string, next: CollectionFilters): Chip[] =>
  value ? [{ key, label, next }] : [];

/** Active filters, one group per filter so its name shows once, with a removable chip per value. */
function chipGroups(filters: CollectionFilters, facets: Facets, currency = "") {
  const { q, min, max, availability } = filters;
  const price = (bound: string, amount: string) => [bound, currency.toUpperCase(), amount].filter(Boolean).join(" ");
  const options = (key: "category" | "collection", list: FilterOption[] = []): Chip[] =>
    list
      .filter(({ handle }) => filters[key].includes(handle))
      .map(({ handle, name }) => ({
        key: handle,
        label: name,
        next: { ...filters, [key]: filters[key].filter((item) => item !== handle) },
      }));
  const attributeLabel = (handle: string) =>
    facets.attributes?.find((group) => group.handle === handle)?.label ?? handle;
  const handleOf = (item: string) => item.slice(0, item.indexOf(":"));
  // Relevance only exists for a search.
  const sort = filters.sort === "relevance" ? "-season" : filters.sort;
  const groups: { key: string; label: string; chips: Chip[] }[] = [
    { key: "q", label: "Search", chips: single("q", q, q ?? "", { ...filters, q: "", sort }) },
    { key: "category", label: "Category", chips: options("category", facets.categories) },
    { key: "collection", label: "Collection", chips: options("collection", facets.collections) },
    ...[...new Set(filters.attr.map(handleOf))].map((handle) => ({
      key: `attr:${handle}`,
      label: attributeLabel(handle),
      chips: filters.attr.filter((item) => handleOf(item) === handle).map((item) => ({
        key: item,
        label: item.slice(handle.length + 1),
        next: { ...filters, attr: filters.attr.filter((other) => other !== item) },
      })),
    })),
    {
      key: "price",
      label: "Price",
      chips: [
        ...single("min", min, price("Min", min), { ...filters, min: "" }),
        ...single("max", max, price("Max", max), { ...filters, max: "" }),
      ],
    },
    {
      key: "availability",
      label: "Availability",
      chips: single("availability", availability, availability === "in-stock" ? "In stock" : "Out of stock", {
        ...filters,
        availability: "",
      }),
    },
  ];
  return groups.filter(({ chips }) => chips.length);
}

/** The chip that stays after `clicked` goes: the next one, else the previous. Clear all leaves only the search. */
function survivingChip(root: HTMLElement, clicked: HTMLElement) {
  const chips = [...root.querySelectorAll<HTMLElement>("[data-chip]")];
  const index = chips.indexOf(clicked);
  return index < 0 ? chips.find((chip) => chip.dataset.chip === "q") : (chips[index + 1] ?? chips[index - 1]);
}

const opensElsewhere = (event: React.MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * Chips read the optimistic filters, so removing several quickly never restores one.
 * They stay real links for new tabs and for use without JavaScript.
 */
export function ActiveFilters({
  facets,
  currency,
  emptyFocusId,
}: {
  facets: Facets;
  currency?: string;
  /** Element that takes focus once no chip is left. */
  emptyFocusId: string;
}) {
  const { filters, apply } = useListing();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const groups = chipGroups(filters, facets, currency);
  if (!groups.length) return null;

  const link = (next: CollectionFilters) => ({
    href: filterQuery({ ...next, page: 1 }),
    onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (opensElsewhere(event)) return;
      event.preventDefault();
      // The clicked link is about to unmount, which would drop focus to the page.
      const target = root.current && survivingChip(root.current, event.currentTarget);
      (target ?? document.getElementById(emptyFocusId))?.focus();
      apply(next);
    },
  });

  return (
    <div ref={root} role="group" aria-label="Active filters" className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2">
      {groups.map((group) => (
        <div key={group.key} role="group" aria-labelledby={`${id}-${group.key}`} className="flex min-w-0 flex-wrap items-center gap-2">
          <span id={`${id}-${group.key}`} className="text-sm text-wax-muted">
            {group.label}
          </span>
          {group.chips.map((chip) => (
            <Button key={chip.key} asChild variant="outline" size="sm" className="gap-1 px-2 wrap-anywhere font-semibold sm:gap-2 sm:px-3">
              <Link {...link(chip.next)} data-chip={chip.key}>
                <span className="sr-only">Remove {group.label}: </span>
                {chip.label}
                <X size={14} aria-hidden="true" className="shrink-0" />
              </Link>
            </Button>
          ))}
        </div>
      ))}
      {activeCount(filters) > 0 && (
        <Button asChild variant="ghost" size="sm" className="-ms-3">
          <Link {...link(withoutFilters(filters))}>Clear all</Link>
        </Button>
      )}
    </div>
  );
}
