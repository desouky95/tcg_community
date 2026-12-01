"use client";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { Label } from "@tcg/ui-web/components/primitives/label";
import { Select } from "@tcg/ui-web/components/radix/select";
import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import {
  filterQuery,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import {
  activeCount,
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
          <Select.Value />
        </Select.Trigger>
        <Select.Content side="bottom">
          {sortOptions(!!filters.q, priceAvailable).map(([value, label]) => (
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
      className="sticky top-36 max-h-[calc(100dvh-10rem)] transition-[top] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] in-data-header-hidden:top-8 overflow-y-auto overscroll-contain pe-2 [scrollbar-width:thin]"
      onKeyDown={keepSearchFromSubmitting}
      onSubmit={(event) => {
        event.preventDefault();
        if (!invalid) apply(formFilters(event.currentTarget));
      }}
    >
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      <input type="hidden" name="sort" value={filters.sort} />
      <div className="flex min-h-11 items-center justify-between pb-2">
        <h2 className="font-display text-lg font-semibold">Filters</h2>
        {count > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMin("");
              setMax("");
              apply({ ...filters, category: [], collection: [], attr: [], min: "", max: "", availability: "" });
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
