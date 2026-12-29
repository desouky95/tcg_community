"use client";

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { Textarea } from "@tcg/ui-web/components/primitives/textarea";
import { ToggleGroup } from "@tcg/ui-web/components/radix/toggle-group";
import { groupCards, type GroupBy } from "@tcg/ui-web/lib";
import { Hand, Plus, X } from "lucide-react";
import { Dialog } from "@tcg/ui-web/components/radix/dialog";
import { resizedImage } from "../../lib/images";
import { Tooltip } from "@tcg/ui-web/components/radix/tooltip";
import {
  CardThumb,
  cardsUrl,
  formatMoney,
  formatPrice,
  isAvailable,
  maxQuantity,
  plural,
  QuantityStepper,
  SectionTag,
  StockNote,
  type CardPage,
  type MissingCard,
  type Selection,
} from "./shared";
import { exampleInput, parsePastedNumbers, type PastedEntry } from "./parse-numbers";
import { badgeText, PromotionLabel, SalePrice } from "../sale-price";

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

const HINT_KEY = "missing-list-album-hint-dismissed";

/** Touch has no hover: press and hold calls `onHold` instead of the tap. `consumed()` tells the click a hold just happened. */
function useHold(onHold: () => void) {
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const cancel = () => window.clearTimeout(timer.current);
  const handlers = {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.pointerType !== "touch") return;
      held.current = false;
      timer.current = window.setTimeout(() => {
        held.current = true;
        onHold();
      }, 450);
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (event: React.MouseEvent) => held.current && event.preventDefault(),
  };
  const consumed = () => {
    const was = held.current;
    held.current = false;
    return was;
  };
  return { handlers, consumed };
}

/** Tile content. Phones show the card art; the number and price move to a chip and a strip over it. */
function TileFace({ card, label, picked, available }: { card: MissingCard; label: string; picked: boolean; available: boolean }) {
  const art = !!card.image;
  return (
    <>
      {art && (
        <img
          {...resizedImage(card.image!, "34vw")}
          alt=""
          loading="lazy"
          aria-hidden="true"
          className={`absolute inset-0 size-full rounded-[inherit] bg-surface-well object-contain sm:hidden ${available ? "" : "opacity-50 grayscale"}`}
        />
      )}
      <span className="flex min-w-0 flex-col items-center gap-0.5 leading-tight">
        <span
          className={`${label.length > 4 ? "break-words px-0.5 text-center text-[0.6875rem]" : ""} ${available ? "" : "line-through"} ${
            art ? "max-sm:absolute max-sm:start-1 max-sm:top-1 max-sm:rounded max-sm:bg-primary-500 max-sm:px-1.5 max-sm:text-xs max-sm:text-primary-50 max-sm:no-underline" : ""
          }`}
        >
          {label}
        </span>
        {/* Whole amounts drop ".00" so the currency still fits the tile. */}
        {card.price !== null && available && (
          <span
            className={`whitespace-nowrap font-body text-[0.6875rem] font-medium ${picked ? "text-primary-100" : "text-brand-ink-muted"} ${
              art
                ? `max-sm:absolute max-sm:inset-x-0 max-sm:bottom-0 max-sm:py-0.5 max-sm:text-xs max-sm:font-bold ${picked ? "max-sm:bg-primary-500 max-sm:text-signature-lime-500" : "max-sm:bg-background/95 max-sm:text-brand-ink"}`
                : ""
            }`}
          >
            {formatPrice(card.price, card.currencyCode)}
          </span>
        )}
        {art && !available && (
          <span className="absolute inset-x-0 bottom-0 bg-background/95 py-0.5 font-body text-xs font-bold text-brand-ink-muted sm:hidden">Sold out</span>
        )}
        {card.promotion && (
          <span className={art ? "max-sm:absolute max-sm:bottom-6 max-sm:start-1" : ""}>
            <PromotionLabel badge={card.promotion} compact withEnd />
          </span>
        )}
      </span>
    </>
  );
}

function AlbumTile({ card, label, selection, onDetails }: { card: MissingCard; label: string; selection: Selection; onDetails: (card: MissingCard) => void }) {
  const choice = selection.selected[card.variantId];
  const available = isAvailable(card);
  const status = available ? "in stock" : "sold out";
  const price = card.price !== null ? formatMoney(card.price, card.currencyCode) : null;
  const hold = useHold(() => onDetails(card));
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          aria-pressed={!!choice}
          // Not `disabled`: sold-out tiles still open the tooltip and the hold-to-view sheet.
          aria-disabled={!available}
          aria-label={`${card.number} ${card.name}, ${price ? `${price}, ` : ""}${status}${card.promotion ? `, ${badgeText(card.promotion, true)}` : ""}`}
          {...hold.handlers}
          onClick={() => {
            if (!hold.consumed() && available) selection.toggle(card, !choice);
          }}
          className={`focus-ring relative grid aspect-[3/4] min-h-11 select-none place-items-center rounded-md border font-display text-sm font-semibold tabular-nums transition-colors [-webkit-touch-callout:none] ${
            choice
              ? "border-brand-ink bg-primary-500 text-primary-50 ring-2 ring-signature-lime-500 ring-offset-2 ring-offset-background"
              : available
                ? "border-wax-line bg-card text-brand-ink hover:border-brand-ink"
                : "cursor-not-allowed border-transparent bg-surface-well text-primary-300 dark:text-primary-200"
          }`}
        >
          <TileFace card={card} label={label} picked={!!choice} available={available} />
          {choice && choice.quantity > 1 && (
            <span className="absolute -end-1.5 -top-1.5 z-10 grid h-5 min-w-5 place-items-center rounded-full bg-signature-lime-500 px-1 text-[0.6875rem] text-primary-700">×{choice.quantity}</span>
          )}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Content side="top" className="flex max-w-64 gap-3 bg-card p-2 font-normal text-brand-ink">
        <CardThumb card={card} className="h-[4.5rem] w-[3.375rem]" sizes="54px" />
        <span className="min-w-0 py-0.5">
          <SectionTag section={card.section} />
          <span className="mt-1 block font-display text-sm font-semibold leading-snug">{card.number} · {card.name || "Untitled card"}</span>
          <span className="mt-0.5 block text-brand-ink-muted">{price ?? "Price unavailable"} · {status}</span>
        </span>
      </Tooltip.Content>
    </Tooltip.Root>
  );
}

/** Phone-sized bottom sheet with the card's art and details, opened by pressing and holding an album tile. */
function CardSheet({ card, selection, onClose }: { card: MissingCard | null; selection: Selection; onClose: () => void }) {
  const choice = card ? selection.selected[card.variantId] : undefined;
  return (
    <Dialog.Root open={!!card} onOpenChange={(open) => !open && onClose()}>
      {card && (
        <Dialog.Content
          aria-describedby={undefined}
          className="inset-x-0 bottom-0 left-0 top-auto max-h-[85dvh] w-full translate-x-0 translate-y-0 rounded-b-none rounded-t-xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex gap-4">
            <CardThumb card={card} className="h-44 w-[8.25rem] text-base" sizes="132px" />
            <div className="min-w-0 flex-1 pt-1">
              <SectionTag section={card.section} />
              <Dialog.Title className="mt-2 text-xl leading-tight">{card.number}</Dialog.Title>
              <p className="mt-1 font-semibold leading-snug">{card.name || "Untitled card"}</p>
              <p className="mt-3 font-bold tabular-nums">
                <SalePrice
                  price={card.price === null ? "Price unavailable" : formatMoney(card.price, card.currencyCode)}
                  was={card.originalPrice ? formatMoney(card.originalPrice, card.currencyCode) : null}
                  badge={card.promotion}
                  withEnd
                />
              </p>
              <p className="mt-1"><StockNote card={card} /></p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            {choice ? (
              <>
                <QuantityStepper card={card} quantity={choice.quantity} onChange={(quantity) => selection.setQuantity(card, quantity)} />
                <Button variant="outline" className="flex-1" onClick={() => selection.toggle(card, false)}>Remove</Button>
              </>
            ) : (
              <Button tone="primary" className="flex-1" disabled={!isAvailable(card)} onClick={() => selection.toggle(card, true)}>
                <Plus aria-hidden="true" className="size-4" /> Pick sticker
              </Button>
            )}
            <Dialog.Close asChild>
              <Button variant="outline">Done</Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      )}
    </Dialog.Root>
  );
}

function Album({ cards, kind, selection }: { cards: MissingCard[]; kind: Kind; selection: Selection }) {
  const [mode, setMode] = useGroupBy(kind);
  const [details, setDetails] = useState<MissingCard | null>(null);
  const [hint, setHint] = useState(() => localStorage.getItem(HINT_KEY) !== "1");
  const hasArt = cards.some((card) => card.image);
  const dismissHint = () => {
    setHint(false);
    localStorage.setItem(HINT_KEY, "1");
  };
  const openDetails = (card: MissingCard) => {
    setDetails(card);
    if (hint) dismissHint();
  };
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
          <p className="mt-1 text-sm text-brand-ink-muted">Tap a number to pick it. <span className="sm:hidden">Press and hold a sticker to see its details. </span><span className="max-sm:hidden">Hover a number to see the card. </span>Set quantities in your selection.</p>
        </div>
        <ToggleGroup.Root
          type="single"
          value={mode}
          onValueChange={(next) => next && setMode(next as GroupBy)}
          aria-label="Group stickers by"
          className="inline-flex rounded-md border border-wax-line bg-card p-1"
        >
          {GROUP_BY_OPTIONS.map((option) => (
            <ToggleGroup.Item key={option.value} value={option.value} className="min-h-11 px-3 text-xs whitespace-nowrap">
              {option.label}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
        <ul className="flex gap-4 text-xs text-brand-ink-muted" aria-label="Legend">
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-primary-500 ring-2 ring-signature-lime-500" />Picked</li>
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-wax-line bg-card" />Available</li>
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-surface-well" />Sold out</li>
        </ul>
      </div>
      {hint && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-wax-line bg-card py-1 ps-3 text-sm sm:hidden">
          <Hand aria-hidden="true" className="size-4 shrink-0 text-secondary-500" />
          <p className="flex-1">Tap a sticker to pick it. Press and hold to see its details.</p>
          <button type="button" onClick={dismissHint} aria-label="Dismiss tip" className="focus-ring grid size-11 shrink-0 place-items-center rounded-md text-brand-ink-muted">
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
      <CardSheet card={details} selection={selection} onClose={() => setDetails(null)} />
      <Tooltip.Provider delayDuration={300}>
      {groups.map(({ key, label: group, cards: groupCards, prefix }) => {
        const picked = groupCards.filter((card) => selection.selected[card.variantId]).length;
        return (
          <div key={key} className="mt-6">
            <h3 className="-mx-1 mb-2 flex items-baseline gap-2 bg-background px-1 py-2 max-sm:sticky max-sm:top-0 max-sm:z-20">
              <span className="font-display font-semibold">{group}</span>
              <span className="text-sm text-brand-ink-muted">{prefix && `${prefix} · `}{plural(groupCards.length, "sticker")}{picked ? ` · ${picked} picked` : ""}</span>
            </h3>
            <div className={`grid sm:grid-cols-8 sm:gap-1.5 xl:grid-cols-10 ${hasArt ? "grid-cols-4 gap-2" : "grid-cols-5 gap-1.5"}`}>
              {groupCards.map((card) => (
                <AlbumTile key={card.variantId} card={card} label={tileLabel(card.number, prefix)} selection={selection} onDetails={openDetails} />
              ))}
            </div>
          </div>
        );
      })}
      </Tooltip.Provider>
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
      <section aria-labelledby={`${inputId}-label`} className="rounded-xl border border-wax-line bg-card p-4 sm:p-5">
        <label id={`${inputId}-label`} htmlFor={inputId} className="font-display font-semibold">Paste or type the stickers you’re missing</label>
        <p id={`${inputId}-hint`} className="mt-1 text-sm text-brand-ink-muted">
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
          <p role="status" className="mt-3 text-sm text-brand-ink-muted">Loading the sticker list…</p>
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
                        ? "bg-surface-well text-brand-ink-muted line-through"
                        : "border border-dashed border-danger-500 bg-card text-danger-600"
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
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 text-sm text-brand-ink-muted">
              <span><b className="text-brand-ink">{found.length}</b> found</span>
              <span><b className="text-brand-ink">{resolved.filter((entry) => entry.status === "sold").length}</b> sold out</span>
              <span><b className="text-brand-ink">{resolved.filter((entry) => entry.status === "missing").length}</b> not in set</span>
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
