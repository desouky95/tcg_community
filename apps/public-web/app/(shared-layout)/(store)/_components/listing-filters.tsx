"use client";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { Label } from "@tcg/ui-web/components/primitives/label";
import { Select } from "@tcg/ui-web/components/radix/select";
import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import {
  activeCount,
  filterQuery,
  withoutFilters,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import {
  FilterFields,
  formFilters,
  keepSearchFromSubmitting,
  PriceRange,
  type Facets,
} from "./filter-fields";

const Listing = createContext<{
  filters: CollectionFilters;
  apply: (next: CollectionFilters) => void;
} | null>(null);

export function useListing() {
  const value = use(Listing);
  if (!value) throw new Error("useListing must be used inside ListingFilters");
  return value;
}

/**
 * Owns client navigation for the listing: controls show the chosen filters at
 * once, while the previous results stay on screen, dimmed, until the new ones arrive.
 */
export function ListingFilters({
  filters,
  children,
}: {
  filters: CollectionFilters;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(filters);
  const apply = (next: CollectionFilters) =>
    startTransition(() => {
      setOptimistic(next);
      router.push(filterQuery({ ...next, page: 1 }), { scroll: false });
    });
  return (
    <Listing value={{ filters: optimistic, apply }}>
      <div data-pending={pending || undefined} className="group/listing">
        {children}
      </div>
    </Listing>
  );
}

const sortOptions = (q: boolean, price: boolean) => [
  ...(q ? [["relevance", "Relevance"]] : []),
  ["-season", "Season, new to old"],
  ["season", "Season, old to new"],
  ["newest", "Date, new to old"],
  ["oldest", "Date, old to new"],
  ["title", "Alphabetically, A–Z"],
  ["-title", "Alphabetically, Z–A"],
  ...(price ? [["price", "Price, low to high"], ["-price", "Price, high to low"]] : []),
];

/** Sort by: controlled on desktop (applies at once), a form default in the drawer. */
export function SortSelect({
  id,
  priceAvailable,
  inForm = false,
  className,
}: {
  id: string;
  priceAvailable: boolean;
  inForm?: boolean;
  className?: string;
}) {
  const { filters, apply } = useListing();
  const options = sortOptions(!!filters.q, priceAvailable);
  return (
    <div className={className}>
      <Label htmlFor={id} className="shrink-0 whitespace-nowrap font-display text-sm font-semibold">
        Sort by
      </Label>
      <Select.Root
        {...(inForm
          ? { name: "sort", defaultValue: filters.sort }
          : { value: filters.sort, onValueChange: (sort: string) => apply({ ...filters, sort }) })}
      >
        <Select.Trigger id={id} className="font-body">
          {/* Radix left the streamed trigger blank until opened; the drawer form is uncontrolled, so it keeps Radix's own label. */}
          <Select.Value>{inForm ? undefined : options.find(([value]) => value === filters.sort)?.[1]}</Select.Value>
        </Select.Trigger>
        <Select.Content side="bottom">
          {options.map(([value, label]) => (
            <Select.Item key={value} value={value}>
              {label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    </div>
  );
}

/** Desktop sidebar: every checkbox and radio change applies at once; price applies on its button. */
export function FilterPanel({
  facets,
  priceAvailable,
  stockAvailable,
  currency,
}: {
  facets: Facets;
  priceAvailable: boolean;
  stockAvailable: boolean;
  currency?: string;
}) {
  const { filters, apply } = useListing();
  const [min, setMin] = useState(filters.min);
  const [max, setMax] = useState(filters.max);
  const invalid = !!min && !!max && Number(min) > Number(max);
  const count = activeCount(filters);
  return (
    <form
      method="get"
      aria-label="Filters"
      // `relative`: Radix's hidden inputs and sr-only legends are absolute; unanchored they stretch the page past the footer.
      className="relative max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain pe-2 [scrollbar-width:thin]"
      onKeyDown={keepSearchFromSubmitting}
      onSubmit={(event) => {
        event.preventDefault();
        if (!invalid) apply(formFilters(event.currentTarget));
      }}
    >
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      <input type="hidden" name="sort" value={filters.sort} />
      <div className="sticky top-0 z-10 flex min-h-11 items-center justify-between bg-background pb-2">
        <h2 className="font-display text-lg font-semibold">Filters</h2>
        {count > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMin("");
              setMax("");
              apply(withoutFilters(filters));
            }}
          >
            Clear all ({count})
          </Button>
        )}
      </div>
      <FilterFields
        filters={filters}
        facets={facets}
        mode={{
          live: true,
          onToggle: (name, value, on) =>
            apply({
              ...filters,
              [name]: on ? [...filters[name], value] : filters[name].filter((item) => item !== value),
            }),
          onAvailability: (availability) => apply({ ...filters, availability }),
        }}
        stockAvailable={stockAvailable}
        price={
          priceAvailable && (
            <PriceRange
              currency={currency}
              min={min}
              max={max}
              onMin={setMin}
              onMax={setMax}
              invalid={invalid}
              submit={
                <Button type="submit" variant="outline" tone="primary" size="sm" disabled={invalid}>
                  Apply price
                </Button>
              }
            />
          )
        }
      />
    </form>
  );
}

/**
 * Appends the next page under the grid; without JavaScript it is a plain link to it.
 * Only the button shows loading, so the cards already on screen stay readable.
 * Focus moves to the first new product so keyboard users continue where they were.
 */
export function LoadMore({ href, shown, total }: { href?: string; shown: number; total: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const from = useRef<number | null>(null);
  useEffect(() => {
    if (from.current === null || shown <= from.current) return;
    document
      .querySelectorAll<HTMLElement>("#listing-products > *")
      [from.current]?.querySelector<HTMLElement>("a")
      ?.focus();
    from.current = null;
  }, [shown]);
  return (
    <div className="mt-14 flex flex-col items-center gap-4 text-center">
      <p aria-live="polite" className="text-sm text-wax-muted tabular-nums">
        {shown < total ? `Showing ${shown} of ${total} products` : `You've seen all ${total} products`}
      </p>
      <div aria-hidden="true" className="h-0.5 w-48 overflow-hidden rounded-full bg-wax-line">
        <div
          className="h-full rounded-full bg-primary-500 motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out"
          style={{ width: `${Math.min(100, (shown / total) * 100)}%` }}
        />
      </div>
      {href && (
        <Button asChild variant="outline" loading={pending} className="mt-2 min-w-48">
          <Link
            href={href}
            scroll={false}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              event.preventDefault();
              from.current = shown;
              startTransition(() => router.push(href, { scroll: false }));
            }}
          >
            {pending ? "Loading products…" : "Load more products"}
          </Link>
        </Button>
      )}
    </div>
  );
}
