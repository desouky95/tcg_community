"use client";

import { use, useEffect, useId, useRef, useState } from "react";
import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { Checkbox } from "@tcg/ui-web/components/radix/checkbox";
import { ToggleGroup } from "@tcg/ui-web/components/radix/toggle-group";
import { Check, Search, X } from "lucide-react";
import { Select } from "@tcg/ui-web/components/radix/select";
import { SalePrice } from "../sale-price";
import { PAGE_SIZE } from "./page-size";
import {
  CardThumb,
  cardsUrl,
  formatMoney,
  isAvailable,
  plural,
  QuantityStepper,
  SectionTag,
  StockNote,
  type CardPage,
  type MissingCard,
  type Selection,
} from "./shared";

type Filter = "all" | "in_stock" | "selected";

function CardPrice({ card }: { card: MissingCard }) {
  const price = card.price === null ? "Price unavailable" : formatMoney(card.price, card.currencyCode);
  return <SalePrice price={price} was={card.originalPrice ? formatMoney(card.originalPrice, card.currencyCode) : null} badge={card.promotion} withEnd />;
}

function CardTile({ card, selection }: { card: MissingCard; selection: Selection }) {
  const choice = selection.selected[card.variantId];
  const available = isAvailable(card);
  return (
    <article className={`flex h-full flex-col gap-3 rounded-xl border p-3 ${choice ? "border-brand-ink bg-card ring-1 ring-brand-ink" : available ? "border-wax-line bg-card" : "border-wax-line bg-surface-sunken"}`}>
      <div className="flex gap-3">
        <CardThumb card={card} sizes="72px" className={`h-24 w-[4.5rem] ${available ? "" : "opacity-60"}`} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 font-display text-xs font-semibold tracking-wide text-brand-ink-muted">
            {card.number || "Card"}
            <SectionTag section={card.section} />
          </p>
          <h3 className={`mt-0.5 line-clamp-2 font-semibold leading-snug ${available ? "" : "text-brand-ink-muted"}`}>{card.name || "Untitled card"}</h3>
          <p className="mt-1.5 text-sm font-bold tabular-nums">
            <CardPrice card={card} />
          </p>
        </div>
      </div>
      <div className="mt-auto flex min-h-11 items-center justify-between gap-3 border-t border-wax-line pt-3">
        {available ? (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
            <Checkbox checked={!!choice} onCheckedChange={(checked) => selection.toggle(card, checked === true)} aria-label={`Select ${card.number} ${card.name}`} />
            <span>{choice ? "Selected" : "Select"}</span>
          </label>
        ) : (
          <StockNote card={card} />
        )}
        {choice ? (
          <QuantityStepper card={card} quantity={choice.quantity} onChange={(quantity) => selection.setQuantity(card, quantity)} />
        ) : (
          available && <StockNote card={card} />
        )}
      </div>
    </article>
  );
}

export function MissingListGrid({ productId, selection, firstPage }: {
  productId: string;
  selection: Selection;
  /** First page of cards, streamed with the product page; null when it could not be loaded. */
  firstPage: Promise<CardPage | null>;
}) {
  const initial = use(firstPage);
  const skipFirstLoad = useRef(!!initial);
  const searchId = useId();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<CardPage | null>(initial);
  const [loading, setLoading] = useState(!initial);
  const [loadError, setLoadError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const pageId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const selectedCards = Object.values(selection.selected).map(({ card }) => card);

  useEffect(() => {
    if (skipFirstLoad.current) {
      skipFirstLoad.current = false;
      return;
    }
    if (filter === "selected") return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    const params: Record<string, string> = { page: String(page), search, limit: String(PAGE_SIZE) };
    if (filter === "in_stock") params.in_stock = "1";
    fetch(cardsUrl(productId, params), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        setResult((await response.json()) as CardPage);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError("Cards are temporarily unavailable. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filter, page, productId, refresh, search]);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    if (filter === "selected") setFilter("all");
  }

  // The pager sits under the grid, so a new page starts at the top of the section.
  function goToPage(next: number) {
    setPage(next);
    sectionRef.current?.scrollIntoView({ block: "start" });
  }

  function clearSearch() {
    setSearchInput("");
    setSearch("");
    setPage(1);
  }

  const showingSelected = filter === "selected";
  const cards = showingSelected ? selectedCards : result?.cards ?? [];
  const total = showingSelected ? selectedCards.length : result?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil((result?.total ?? 0) / (result?.limit ?? PAGE_SIZE)));
  const exact = search && !showingSelected && page === 1 && result?.cards[0]?.number.toLocaleLowerCase() === search.toLocaleLowerCase()
    ? result.cards[0]
    : null;

  return (
    <section ref={sectionRef} aria-labelledby="missing-cards-heading" className="min-w-0 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="missing-cards-heading" className="font-display text-xl font-semibold">Cards in this set</h2>
          {(result || showingSelected) && <p className="mt-1 text-sm text-brand-ink-muted">{plural(total, "card")}</p>}
        </div>
        <ToggleGroup.Root
          type="single"
          value={filter}
          onValueChange={(next) => {
            if (!next) return;
            setFilter(next as Filter);
            setPage(1);
          }}
          aria-label="Filter cards"
          className="inline-flex rounded-md border border-wax-line bg-card p-1"
        >
          <ToggleGroup.Item value="all" className="min-h-11">All</ToggleGroup.Item>
          <ToggleGroup.Item value="in_stock" className="min-h-11">In stock</ToggleGroup.Item>
          <ToggleGroup.Item value="selected" className="min-h-11">
            Selected · {selectedCards.length}
          </ToggleGroup.Item>
        </ToggleGroup.Root>
      </div>

      <form onSubmit={submitSearch} className="mt-4 flex gap-2">
        <label htmlFor={searchId} className="sr-only">Search by sticker number or name</label>
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-brand-ink-muted" />
          <input
            id={searchId}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Sticker number or player name"
            className="focus-ring min-h-12 w-full rounded-md border border-wax-line bg-card ps-9 pe-12"
          />
          {searchInput && (
            <button type="button" onClick={clearSearch} aria-label="Clear search" className="focus-ring absolute end-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-md text-brand-ink-muted">
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      {exact && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-brand-ink-muted">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-wax-line bg-card px-3 py-1 font-semibold text-brand-ink">
            <Check aria-hidden="true" className="size-3.5" /> Exact match: {exact.number}
          </span>
          {(result?.total ?? 0) > 1 && <span>then {plural((result?.total ?? 1) - 1, "more result")}</span>}
        </p>
      )}

      {loading && !showingSelected ? (
        <BrandLoader className="mt-6" label="Loading cards…" />
      ) : loadError && !showingSelected ? (
        <div role="alert" className="mt-6 rounded-lg border border-wax-line p-5">
          <p>{loadError}</p>
          <Button className="mt-4" variant="outline" onClick={() => setRefresh((value) => value + 1)}>Try again</Button>
        </div>
      ) : !cards.length ? (
        <div className="mt-6 rounded-lg border border-wax-line p-5">
          <p>{showingSelected ? "You haven’t selected any cards yet." : search ? `No cards match “${search}”.` : "No cards to show."}</p>
          {search && !showingSelected && <Button className="mt-4" variant="outline" onClick={clearSearch}>Clear search</Button>}
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <li key={card.variantId}><CardTile card={card} selection={selection} /></li>
          ))}
        </ul>
      )}

      {!showingSelected && result && pageCount > 1 && (
        <nav aria-label="Card pages" className="mt-6 flex items-center justify-between gap-4">
          <Button variant="outline" disabled={loading || page <= 1} onClick={() => goToPage(page - 1)}>Previous</Button>
          <div className="flex items-center gap-2">
            <label htmlFor={pageId} className="sr-only">Go to page</label>
            <Select.Root value={String(page)} onValueChange={(value) => goToPage(Number(value))} disabled={loading}>
              <Select.Trigger id={pageId} className="font-body tabular-nums">
                <Select.Value>Page {page} of {pageCount}</Select.Value>
              </Select.Trigger>
              <Select.Content side="top">
                {Array.from({ length: pageCount }, (_, index) => (
                  <Select.Item key={index} value={String(index + 1)} className="tabular-nums">
                    Page {index + 1} · cards {index * result.limit + 1}–{Math.min((index + 1) * result.limit, result.total)}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
          </div>
          <Button variant="outline" disabled={loading || page >= pageCount} onClick={() => goToPage(page + 1)}>Next</Button>
        </nav>
      )}
    </section>
  );
}
