"use client";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { CountPill } from "@tcg/ui-web/components/primitives/count-pill";
import { IconButton } from "@tcg/ui-web/components/primitives/icon-button";
import { Dialog } from "@tcg/ui-web/components/radix/dialog";
import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { activeCount, filterQuery, withoutFilters } from "../../../../src/lib/catalog/collection-queries";
import { FilterFields, formFilters, keepSearchFromSubmitting, PriceRange, type Facets } from "./filter-fields";
import { SortSelect, useListing } from "./listing-filters";

/** Below the desktop breakpoint: Sort and filters in one drawer, applied together. */
export function FilterDrawer({ facets, priceAvailable, stockAvailable, currency }: { facets: Facets; priceAvailable: boolean; stockAvailable: boolean; currency?: string }) {
  const { filters, apply } = useListing();
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(filters.min);
  const [max, setMax] = useState(filters.max);
  const invalid = !!min && !!max && Number(min) > Number(max);
  const count = activeCount(filters);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="outline" tone="primary" size="sm" className="lg:hidden">
          <SlidersHorizontal size={17} aria-hidden="true" /> Filter &amp; Sort
          {count > 0 && <CountPill className="bg-primary-500 text-primary-50"><span className="sr-only">active: </span>{count}</CountPill>}
        </Button>
      </Dialog.Trigger>
      <Dialog.Content placement="end" className="p-0" aria-describedby={undefined}>
        <div className="flex shrink-0 items-center justify-between border-b border-wax-line px-6 py-4">
          <Dialog.Title className="text-xl">Filter &amp; Sort</Dialog.Title>
          <Dialog.Close asChild>
            <IconButton aria-label="Close filters" variant="ghost">
              <X size={21} aria-hidden="true" />
            </IconButton>
          </Dialog.Close>
        </div>
        <form
          method="get"
          className="flex min-h-0 flex-1 flex-col"
          onKeyDown={keepSearchFromSubmitting}
          onSubmit={(event) => {
            event.preventDefault();
            if (invalid) return;
            apply(formFilters(event.currentTarget));
            setOpen(false);
          }}
        >
          {filters.q && <input type="hidden" name="q" value={filters.q} />}
          {/* `relative`: Radix's hidden form inputs and sr-only legends are absolute; unanchored they stretch the dialog past the viewport. */}
          <div className="relative min-h-0 flex-1 overflow-y-auto px-6 pb-6">
            <SortSelect id="drawer-sort" inForm priceAvailable={priceAvailable} className="grid gap-2 py-5" />
            <FilterFields
              filters={filters}
              facets={facets}
              mode={{ live: false }}
              stockAvailable={stockAvailable}
              price={priceAvailable && <PriceRange currency={currency} min={min} max={max} onMin={setMin} onMax={setMax} invalid={invalid} />}
            />
          </div>
          <div className="flex shrink-0 gap-3 border-t border-wax-line p-6 [&>*]:flex-1">
            <Button asChild variant="outline" tone="primary">
              <a href={filterQuery(withoutFilters(filters))}>Clear all</a>
            </Button>
            <Button type="submit" tone="primary" disabled={invalid}>
              Apply
            </Button>
          </div>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
