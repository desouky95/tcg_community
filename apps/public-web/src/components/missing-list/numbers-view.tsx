"use client";

import { useDeferredValue, useEffect, useId, useMemo, useState } from "react";
import { Button, Textarea, ToggleGroup } from "@tcg/ui-web";
import { groupCards, type GroupBy } from "@tcg/ui-web/lib";
import { Plus } from "lucide-react";
import {
  cardsUrl,
  formatMoney,
  isAvailable,
  maxQuantity,
  plural,
  type CardPage,
  type MissingCard,
  type Selection,
} from "./shared";
import { exampleInput, parsePastedNumbers, type PastedEntry } from "./parse-numbers";
import { badgeText, PromotionLabel } from "../sale-price";

type Resolved = PastedEntry<MissingCard> & { status: "ok" | "sold" | "missing" };

/** Letters before the first digit: "MEX12x" -> "MEX", "CC-EU5" -> "CC-EU", "RJ" -> "RJ". */
const prefixOf = (number: string) => /^\D*/.exec(number)![0];
type Kind = NonNullable<CardPage["kind"]>;
const GROUP_BY_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "section", label: "Section" },
  { value: "type", label: "Type" },
] as const satisfies readonly { value: GroupBy; label: string }[];
// Same defaults as the collection tracker: sticker albums read by page (team), card sets by subset.
const DEFAULT_GROUP_BY: Record<Kind, GroupBy> = { sticker: "section", card: "type" };
const LABELS = { noSection: "Other", mainSet: "Main set" };

/** "Group by" choice, remembered in this browser per kind; only rendered client-side after cards load. */
function useGroupBy(kind: Kind) {
  const storageKey = `missing-list-group-by:${kind}`;
  const [mode, setMode] = useState<GroupBy>(() => {
    const stored = localStorage.getItem(storageKey);
    return GROUP_BY_OPTIONS.find((option) => option.value === stored)?.value ?? DEFAULT_GROUP_BY[kind];
  });
  const choose = (value: GroupBy) => {
    setMode(value);
    localStorage.setItem(storageKey, value);
  };
  return [mode, choose] as const;
}

/** Most common prefix in a group; tiles drop it ("MEX12x" -> "12x") and keep other numbers whole ("CC-EU5"). */
function mainPrefix(cards: MissingCard[]) {
  const counts = new Map<string, number>();
  for (const card of cards) {
    const prefix = prefixOf(card.number);
    if (prefix !== card.number) counts.set(prefix, (counts.get(prefix) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
const tileLabel = (number: string, prefix: string) =>
  prefix && number.startsWith(prefix) && /\d/.test(number.charAt(prefix.length)) ? number.slice(prefix.length) : number;

function Album({ cards, kind, selection }: { cards: MissingCard[]; kind: Kind; selection: Selection }) {
  const [mode, setMode] = useGroupBy(kind);
  const groups = useMemo(() => {
    // Cards arrive in checklist order; the number prefix (MEX, RSA) stands in for a missing section.
    const ordered = cards.map((card, order) => ({ ...card, order, section: card.section || prefixOf(card.number) || null }));
    // Large sets come back with section sub-groups; the album shows them as flat headings.
    const flat = groupCards(ordered, mode, LABELS).flatMap((group) =>
      group.sub ? group.sub.map((sub) => ({ ...sub, label: `${group.label} · ${sub.label}` })) : [group],
    );
    return flat.map((group) => ({ ...group, label: flat.length === 1 ? `All ${kind}s` : group.label, prefix: mainPrefix(group.cards) }));
  }, [cards, kind, mode]);

  return (
    <section aria-labelledby="album-heading" className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="album-heading" className="font-display text-xl font-semibold">Browse the album</h2>
          <p className="mt-1 text-sm text-primary-400">Tap a number to pick it. Set quantities in your selection.</p>
        </div>
        <ToggleGroup.Root
          type="single"
          value={mode}
          onValueChange={(next) => next && setMode(next as GroupBy)}
          aria-label="Group stickers by"
          className="inline-flex rounded-md border border-wax-line bg-white p-1"
        >
          {GROUP_BY_OPTIONS.map((option) => (
            <ToggleGroup.Item key={option.value} value={option.value} className="min-h-9 px-2.5 text-xs whitespace-nowrap data-[state=on]:bg-primary-500 data-[state=on]:text-primary-50">
              {option.label}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
        <ul className="flex gap-4 text-xs text-primary-400" aria-label="Legend">
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-primary-500 ring-2 ring-signature-lime-500" />Picked</li>
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-wax-line bg-white" />Available</li>
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-paper-200" />Sold out</li>
        </ul>
      </div>
      {groups.map(({ key, label: group, cards: groupCards, prefix }) => {
        const picked = groupCards.filter((card) => selection.selected[card.variantId]).length;
        return (
          <div key={key} className="mt-6">
            <h3 className="mb-2 flex items-baseline gap-2">
              <span className="font-display font-semibold">{group}</span>
              <span className="text-sm text-primary-400">{prefix && `${prefix} · `}{plural(groupCards.length, "sticker")}{picked ? ` · ${picked} picked` : ""}</span>
            </h3>
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 xl:grid-cols-10">
              {groupCards.map((card) => {
                const choice = selection.selected[card.variantId];
                const available = isAvailable(card);
                const label = tileLabel(card.number, prefix);
                const status = available ? "in stock" : "sold out";
                return (
                  <button
                    key={card.variantId}
                    type="button"
                    aria-pressed={!!choice}
                    disabled={!available}
                    title={`${card.number} · ${card.name}${card.price !== null ? ` · ${formatMoney(card.price, card.currencyCode)}` : ""}${card.originalPrice ? ` (was ${formatMoney(card.originalPrice, card.currencyCode)})` : ""}${card.promotion ? ` · ${badgeText(card.promotion, true)}` : ""} · ${status}`}
                    aria-label={`${card.number} ${card.name}, ${status}${card.promotion ? `, ${badgeText(card.promotion, true)}` : ""}`}
                    onClick={() => selection.toggle(card, !choice)}
                    className={`focus-ring relative grid aspect-square min-h-11 place-items-center rounded-md border font-display text-sm font-semibold tabular-nums transition-colors ${
                      choice
                        ? "border-primary-500 bg-primary-500 text-primary-50 ring-2 ring-signature-lime-500 ring-offset-2 ring-offset-paper-50"
                        : available
                          ? "border-wax-line bg-white text-primary-500 hover:border-primary-500"
                          : "cursor-not-allowed border-transparent bg-paper-200 text-primary-300 line-through"
                    }`}
                  >
                    <span className="flex min-w-0 flex-col items-center gap-0.5 leading-tight">
                      <span className={label.length > 4 ? "break-words px-0.5 text-center text-[0.6875rem]" : ""}>{label}</span>
                      {card.promotion && <PromotionLabel badge={card.promotion} compact withEnd />}
                    </span>
                    {choice && choice.quantity > 1 && (
                      <span className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-signature-lime-500 px-1 text-[0.6875rem] text-primary-500">×{choice.quantity}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function MissingListNumbers({ productId, selection }: { productId: string; selection: Selection }) {
  const inputId = useId();
  const [text, setText] = useState("");
  const [cards, setCards] = useState<MissingCard[] | null>(null);
  const [kind, setKind] = useState<Kind>("sticker");
  const [loadError, setLoadError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const deferredText = useDeferredValue(text);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    fetch(cardsUrl(productId, { album: "1" }), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const page = (await response.json()) as CardPage;
        setKind(page.kind ?? "sticker");
        setCards(page.cards);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError("The sticker list is temporarily unavailable. Please try again.");
      });
    return () => controller.abort();
  }, [productId, refresh]);

  const example = useMemo(() => exampleInput((cards ?? []).map((card) => card.number)), [cards]);
  const resolved: Resolved[] = useMemo(
    () =>
      parsePastedNumbers(deferredText, cards ?? []).map((entry) => ({
        ...entry,
        status: !entry.card ? "missing" : isAvailable(entry.card) ? "ok" : "sold",
      })),
    [cards, deferredText],
  );
  const found = resolved.filter((entry) => entry.status === "ok");
  const stickers = found.reduce((sum, entry) => sum + Math.min(entry.quantity, maxQuantity(entry.card!)), 0);

  function selectFound() {
    selection.selectMany(found.map(({ card, quantity }) => ({ card: card!, quantity: Math.min(quantity, maxQuantity(card!)) })));
  }

  if (loadError) {
    return (
      <div role="alert" className="min-w-0 rounded-lg border border-wax-line p-5">
        <p>{loadError}</p>
        <Button className="mt-4" variant="outline" onClick={() => setRefresh((value) => value + 1)}>Try again</Button>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <section aria-labelledby={`${inputId}-label`} className="rounded-xl border border-wax-line bg-white p-4 sm:p-5">
        <label id={`${inputId}-label`} htmlFor={inputId} className="font-display font-semibold">Paste or type the stickers you’re missing</label>
        <p id={`${inputId}-hint`} className="mt-1 text-sm text-primary-400">
          Separate with commas or spaces.{" "}
          {example.range ? `Ranges and quantities work too: ${example.range}, ${example.quantity}.` : example.quantity ? `Add a quantity like ${example.quantity}.` : ""}
        </p>
        <Textarea
          id={inputId}
          aria-describedby={`${inputId}-hint`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={example.text}
          className="mt-3 text-base"
          disabled={!cards}
        />
        {!cards ? (
          <p role="status" className="mt-3 text-sm text-primary-400">Loading the sticker list…</p>
        ) : resolved.length > 0 && (
          <>
            <ul aria-label="Matched stickers" className="mt-4 flex max-h-48 flex-wrap gap-1.5 overflow-auto border-t border-wax-line pt-4">
              {resolved.map((entry) => (
                <li
                  key={entry.key}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-display text-xs font-semibold tracking-wide ${
                    entry.status === "ok"
                      ? "bg-primary-500 text-primary-50"
                      : entry.status === "sold"
                        ? "bg-paper-200 text-primary-400 line-through"
                        : "border border-dashed border-danger-500 bg-white text-danger-600"
                  }`}
                >
                  {entry.status === "ok" && <span aria-hidden="true" className="size-1.5 rounded-full bg-signature-lime-500" />}
                  {entry.label}
                  {entry.quantity > 1 && ` ×${entry.quantity}`}
                  {entry.card?.promotion && <PromotionLabel badge={entry.card.promotion} compact withEnd />}
                  {entry.status === "sold" && <span className="sr-only"> sold out</span>}
                  {entry.status === "missing" && <span className="no-underline"> · not in this set</span>}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 text-sm text-primary-400">
              <span><b className="text-primary-500">{found.length}</b> found</span>
              <span><b className="text-primary-500">{resolved.filter((entry) => entry.status === "sold").length}</b> sold out</span>
              <span><b className="text-primary-500">{resolved.filter((entry) => entry.status === "missing").length}</b> not in set</span>
              <Button tone="primary" className="w-full sm:ms-auto sm:w-auto" disabled={!found.length} onClick={selectFound}>
                <Plus aria-hidden="true" className="size-4" /> Select {plural(stickers, "sticker")}
              </Button>
            </div>
          </>
        )}
      </section>
      {cards && <Album cards={cards} kind={kind} selection={selection} />}
    </div>
  );
}
