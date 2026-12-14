"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BrandLoader, Button, Checkbox, ToggleGroup } from "@tcg/ui-web";
import { Check, Search, X } from "lucide-react";
import { Select } from "@tcg/ui-web/components/radix/select";
import { SalePrice } from "../sale-price";
import {
  cardsUrl,
  formatMoney,
  isAvailable,
  plural,
  QuantityStepper,
  StockNote,
  type CardPage,
  type MissingCard,
  type Selection,
} from "./shared";

type Filter = "all" | "in_stock" | "selected";
const PAGE_SIZE = 24;

function CardPrice({ card }: { card: MissingCard }) {
  const price = card.price === null ? "Price unavailable" : formatMoney(card.price, card.currencyCode);
  return <SalePrice price={price} was={card.originalPrice ? formatMoney(card.originalPrice, card.currencyCode) : null} badge={card.promotion} withEnd />;
}

function CardTile({ card, selection }: { card: MissingCard; selection: Selection }) {
  const choice = selection.selected[card.variantId];
  const available = isAvailable(card);
  return (
    <article className={`flex h-full flex-col gap-3 rounded-xl border p-3 ${choice ? "border-primary-500 bg-white ring-1 ring-primary-500" : available ? "border-wax-line bg-white" : "border-wax-line bg-paper-100"}`}>
      <div className="flex gap-3">
        <div className={`grid h-[4.5rem] w-14 shrink-0 place-items-center overflow-hidden rounded-md text-center font-display text-xs font-semibold tabular-nums ${available ? "bg-paper-200" : "bg-paper-200 text-primary-300"}`}>
          {card.image ? <img src={card.image} alt="" loading="lazy" className="h-full w-full object-contain" /> : card.number || "Card"}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xs font-semibold tracking-wide text-primary-400">{card.number || "Card"}</p>
          <h3 className={`mt-0.5 line-clamp-2 font-semibold leading-snug ${available ? "" : "text-primary-400"}`}>{card.name || "Untitled card"}</h3>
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

export function MissingListGrid({ productId, selection }: { productId: string; selection: Selection }) {
  const searchId = useId();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<CardPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const pageId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const selectedCards = Object.values(selection.selected).map(({ card }) => card);

  useEffect(() => {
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
          {(result || showingSelected) && <p className="mt-1 text-sm text-primary-400">{plural(total, "card")}</p>}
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
          className="inline-flex rounded-md border border-wax-line bg-white p-1"
        >
          <ToggleGroup.Item value="all" className="data-[state=on]:bg-primary-500 data-[state=on]:text-primary-50">All</ToggleGroup.Item>
          <ToggleGroup.Item value="in_stock" className="data-[state=on]:bg-primary-500 data-[state=on]:text-primary-50">In stock</ToggleGroup.Item>
          <ToggleGroup.Item value="selected" className="data-[state=on]:bg-primary-500 data-[state=on]:text-primary-50">
            Selected · {selectedCards.length}
          </ToggleGroup.Item>
        </ToggleGroup.Root>
      </div>

      <form onSubmit={submitSearch} className="mt-4 flex gap-2">
        <label htmlFor={searchId} className="sr-only">Search by sticker number or name</label>
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-primary-400" />
          <input
            id={searchId}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Sticker number or player name"
            className="focus-ring min-h-12 w-full rounded-md border border-wax-line bg-white ps-9 pe-11"
          />
          {searchInput && (
            <button type="button" onClick={clearSearch} aria-label="Clear search" className="focus-ring absolute end-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-md text-primary-400">
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      {exact && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-primary-400">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-wax-line bg-white px-3 py-1 font-semibold text-primary-500">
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
