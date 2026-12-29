"use client";

import { Button } from "@tcg/ui-web/components/primitives/button";
import { Select } from "@tcg/ui-web/components/radix/select";
import { ToggleGroup } from "@tcg/ui-web/components/radix/toggle-group";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "../../providers/CartProvider";
import { cardsUrl, formatMoney, isAvailable, type CardPage, type MissingCard } from "../missing-list/shared";

type Board = { id: string; title: string; cover?: string; href: string };
// One API page (the card endpoint allows at most 48) keeps the board compact; the full list lives on the product page.
const SHOWN = 48;

function addedMessage(failed: number, ar: boolean, count: Intl.NumberFormat) {
  if (!failed) return ar ? "تمت الإضافة إلى السلة." : "Added to your cart.";
  return ar ? `تعذّرت إضافة ${count.format(failed)}. جرّب مرة أخرى.` : `${failed} could not be added. Please try again.`;
}

function BoardHeader({ boards, board, page, ar, count, onSelect }: { boards: Board[]; board: Board; page: CardPage | null; ar: boolean; count: Intl.NumberFormat; onSelect: (id: string) => void }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3.5">
      {board.cover ? <img src={board.cover} alt="" loading="lazy" className="h-[58px] w-11 rounded-md bg-primary-500 object-cover" /> : null}
      <div className="min-w-0">
        <h3 className="font-display text-base leading-tight font-semibold">{board.title}</h3>
        <p className="mt-0.5 text-[13px] text-paper-50/70">
          {page ? (ar ? `أول ${count.format(page.cards.length)} من ${count.format(page.total)}` : `First ${page.cards.length} of ${page.total} shown`) : "\u00a0"}
        </p>
      </div>
      {boards.length > 1 && (
        <Select.Root value={board.id} onValueChange={onSelect} dir={ar ? "rtl" : "ltr"}>
          <Select.Trigger aria-label={ar ? "الألبوم" : "Album"} className="h-11 w-auto rounded-lg border-paper-50/15 bg-primary-500 text-sm text-paper-50 max-sm:w-full sm:ms-auto">
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            {boards.map((b) => <Select.Item key={b.id} value={b.id}>{b.title}</Select.Item>)}
          </Select.Content>
        </Select.Root>
      )}
    </div>
  );
}

function NumberGrid({ page, picked, onPick, ar }: { page: CardPage | null; picked: string[]; onPick: (ids: string[]) => void; ar: boolean }) {
  return (
    <ToggleGroup.Root
      type="multiple"
      value={picked}
      onValueChange={onPick}
      dir={ar ? "rtl" : "ltr"}
      aria-label={ar ? "أرقام الاستيكرات" : "Sticker numbers"}
      aria-busy={!page}
      className="grid grid-cols-5 gap-1.5 min-[480px]:grid-cols-6 min-[640px]:grid-cols-8 min-[1100px]:grid-cols-10"
    >
      {(page?.cards ?? Array.from({ length: SHOWN }, () => null)).map((card, index) =>
        card ? (
          <ToggleGroup.Item
            key={card.variantId}
            value={card.variantId}
            aria-label={`${card.number} ${card.name}`.trim()}
            disabled={!isAvailable(card)}
            className="block aspect-[3/4] min-h-0 overflow-hidden rounded-md border border-paper-50/15 bg-primary-500 px-0.5 font-display text-xs leading-tight font-semibold wrap-anywhere text-paper-50/70 tabular-nums transition-[background-color,color,transform,border-color] duration-300 ease-[cubic-bezier(0.2,0,0,1)] hover:border-secondary-500 hover:text-paper-50 disabled:pointer-events-auto disabled:cursor-not-allowed disabled:line-through disabled:opacity-35 data-[state=on]:-translate-y-0.5 data-[state=on]:border-signature-lime-500 data-[state=on]:bg-signature-lime-500 data-[state=on]:text-primary-700 dark:data-[state=on]:bg-signature-lime-500 motion-reduce:transition-none"
          >
            {card.number}
          </ToggleGroup.Item>
        ) : (
          <span key={index} aria-hidden="true" className="aspect-[3/4] animate-pulse rounded-md border border-paper-50/10 bg-primary-500/60 motion-reduce:animate-none" />
        ),
      )}
    </ToggleGroup.Root>
  );
}

function BoardFooter({ href, selected, note, pending, onAdd, ar, count }: { href: string; selected: number; note: string; pending: boolean; onAdd: () => void; ar: boolean; count: Intl.NumberFormat }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-paper-50/15 pt-5">
      <div aria-live="polite">
        <span className="font-display text-[1.75rem] font-bold tracking-[-0.02em] tabular-nums">{count.format(selected)}</span>{" "}
        <span>{ar ? "استيكر مختار" : selected === 1 ? "sticker selected" : "stickers selected"}</span>
        <small className="block text-[13px] text-paper-50/70">{note}</small>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Link href={href} className="focus-ring inline-flex min-h-11 items-center font-display text-[0.9375rem] font-semibold text-signature-lime-500 underline-offset-4 hover:underline">
          {ar ? "كل الأرقام" : "See every number"}
        </Link>
        <Button
          disabled={!selected || pending}
          onClick={onAdd}
          className="h-[50px] rounded-lg border-signature-lime-500 bg-signature-lime-500 px-5 font-display text-[0.9375rem] font-semibold text-primary-700 hover:brightness-110"
        >
          {pending ? (ar ? "جارٍ الإضافة…" : "Adding…") : ar ? "أضف إلى السلة" : "Add to cart"}
        </Button>
      </div>
    </div>
  );
}

function BoardError({ onRetry, ar }: { onRetry: () => void; ar: boolean }) {
  return (
    <div className="grid justify-items-center gap-4 py-10 text-center">
      <p role="alert" className="text-paper-50/70">{ar ? "القائمة غير متاحة حاليًا." : "The sticker list is temporarily unavailable."}</p>
      <Button variant="outline" onClick={onRetry} className="border-paper-50/40 text-paper-50 hover:border-paper-50/70 hover:bg-paper-50/10">
        {ar ? "حاول مرة أخرى" : "Try again"}
      </Button>
    </div>
  );
}

/** #2 compact board: tap the sticker numbers you need, see the count and total, add them in one go. */
export function FinderBoard({ boards, locale }: { boards: Board[]; locale: "en" | "ar" }) {
  const ar = locale === "ar";
  const { addMany, pending } = useCart();
  const [activeId, setActiveId] = useState(boards[0].id);
  const board = boards.find((b) => b.id === activeId) ?? boards[0];
  const [page, setPage] = useState<CardPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<Record<string, MissingCard>>({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setPage(null);
    setFailed(false);
    setPicked({});
    setMessage("");
    fetch(cardsUrl(board.id, { page: "1", limit: String(SHOWN) }), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        setPage((await response.json()) as CardPage);
      })
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [board.id, attempt]);

  const chosen = Object.values(picked);
  const total = chosen.reduce((sum, card) => sum + (card.price ?? 0), 0);
  const currency = chosen[0]?.currencyCode ?? page?.cards[0]?.currencyCode ?? "egp";
  const count = useMemo(() => new Intl.NumberFormat(ar ? "ar-EG" : "en-EG"), [ar]);

  function pick(ids: string[]) {
    setMessage("");
    const byId = new Map(page?.cards.map((card) => [card.variantId, card]));
    setPicked(Object.fromEntries(ids.flatMap((id) => { const card = picked[id] ?? byId.get(id); return card ? [[id, card]] : []; })));
  }

  async function add() {
    const outcome = await addMany(board.id, chosen.map((card) => ({ variantId: card.variantId, quantity: 1 })));
    setPicked((current) => {
      const next = { ...current };
      for (const id of outcome.addedVariantIds) delete next[id];
      return next;
    });
    setMessage(addedMessage(outcome.failures.length, ar, count));
  }

  return (
    <div className="rounded-2xl border border-paper-50/15 bg-deep-ink-950 p-[clamp(16px,2.5vw,28px)] text-paper-50">
      <BoardHeader boards={boards} board={board} page={page} ar={ar} count={count} onSelect={setActiveId} />

      {failed ? (
        <BoardError onRetry={() => setAttempt((n) => n + 1)} ar={ar} />
      ) : (
        <NumberGrid page={page} picked={Object.keys(picked)} onPick={pick} ar={ar} />
      )}

      <BoardFooter
        href={board.href}
        selected={chosen.length}
        note={message || formatMoney(total, currency)}
        pending={pending}
        onAdd={() => void add()}
        ar={ar}
        count={count}
      />
    </div>
  );
}
