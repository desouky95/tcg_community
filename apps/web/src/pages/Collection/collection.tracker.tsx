import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import type { Card } from "@tcg/api-contracts";
import { Accordion, TrackerTile } from "@tcg/ui-web";
import { api } from "../../lib/api";

const SAVE_DELAY = 600;
const TILE_BATCH = 240;

type Counts = Record<number, number>;
type Change = (card: Card, delta: 1 | -1) => number | undefined;

const entry = ([cardId, quantity]: [number, number]) => ({
  cardId,
  quantity,
  // Spares are what a collector offers for swaps; a card at 0 goes back on the wanted list.
  offeredQuantity: Math.max(quantity - 1, 0),
  wanted: quantity === 0,
});

const entriesPath = (id: string) => `/user-checklists/${encodeURIComponent(id)}/entries`;

const getVersion = async (id: string) =>
  (await api.http.get(`/user-checklists/${encodeURIComponent(id)}/details`)).data.data.version as number;

const xsrfToken = () => {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
};

/** Optimistic per-card counts, saved in debounced batches one request at a time. */
export function useQuickTracker(id: string | undefined) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [counts, setCounts] = useState<Counts>({});
  const countsRef = useRef(counts);
  const pending = useRef(new Map<number, number>());
  const version = useRef<number>(undefined);
  const saving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback(async (): Promise<void> => {
    clearTimeout(timer.current);
    if (!id || saving.current || !pending.current.size) return;
    saving.current = true;
    const batch = new Map(pending.current);
    pending.current.clear();
    const send = async () =>
      api.http.patch(entriesPath(id), {
        expectedVersion: (version.current ??= await getVersion(id)),
        entries: [...batch].map(entry),
      });
    try {
      let response;
      try {
        response = await send();
      } catch (error) {
        // Another tab or the edit page moved the version on; retry once against the latest.
        if ((error as { response?: { status?: number } }).response?.status !== 409) throw error;
        version.current = await getVersion(id);
        response = await send();
      }
      version.current = response.data.data.version;
    } catch {
      version.current = undefined;
      const next = { ...countsRef.current };
      for (const cardId of batch.keys()) if (!pending.current.has(cardId)) delete next[cardId];
      countsRef.current = next;
      setCounts(next);
      toast.error(t("collection.tracker.save_error"));
    } finally {
      saving.current = false;
    }
    if (pending.current.size) return flush();
    void queryClient.invalidateQueries({ queryKey: ["checklists", "cards", id] });
    void queryClient.invalidateQueries({ queryKey: ["collection-summaries"] });
  }, [id, queryClient, t]);

  useEffect(() => {
    if (!id) return;
    // A closing tab cannot await axios; a keepalive request outlives the page.
    const onPageHide = () => {
      if (!pending.current.size || version.current === undefined) return;
      const token = xsrfToken();
      void fetch(`${api.http.defaults.baseURL}${entriesPath(id)}`, {
        method: "PATCH",
        keepalive: true,
        credentials: "include",
        headers: { "Content-Type": "application/json", ...(token && { "X-XSRF-TOKEN": token }) },
        body: JSON.stringify({ expectedVersion: version.current, entries: [...pending.current].map(entry) }),
      });
      pending.current.clear();
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      // Leaving the page inside the save delay must not drop the last taps.
      void flush();
    };
  }, [id, flush]);

  // Stable across renders so memoized tiles only re-render when their own count changes.
  const change = useCallback<Change>((card, delta) => {
    const current = countsRef.current[card.id] ?? card.userCard?.quantity ?? 0;
    const next = Math.max(current + delta, 0);
    if (next === current) return undefined;
    countsRef.current = { ...countsRef.current, [card.id]: next };
    setCounts(countsRef.current);
    pending.current.set(card.id, next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_DELAY);
    return next;
  }, [flush]);

  return { counts, change };
}

type Tracker = ReturnType<typeof useQuickTracker>;

/** Keeps cards the collector just tapped in place, so a filter refresh never moves tiles under their finger. */
const retainTouched = (previous: Card[], cards: Card[], counts: Counts) => {
  const latest = new Map(cards.map((card) => [card.id, card]));
  const kept = previous.flatMap((card) => {
    const fresh = latest.get(card.id);
    return fresh ? [fresh] : card.id in counts ? [card] : [];
  });
  const seen = new Set(kept.map((card) => card.id));
  return [...kept, ...cards.filter((card) => !seen.has(card.id))];
};

const groupBySection = (cards: Card[], fallback: string) => {
  const sections = new Map<string, Card[]>();
  for (const card of cards) {
    const key = card.section?.trim() || fallback;
    const list = sections.get(key);
    if (list) list.push(card);
    else sections.set(key, [card]);
  }
  return [...sections];
};

const QuickTile = memo(function QuickTile({ card, count, onChange }: { card: Card; count: number; onChange: Change }) {
  const { t } = useTranslation();
  return (
    <TrackerTile
      number={card.number}
      name={card.name}
      count={count}
      onIncrement={() => onChange(card, 1)}
      onDecrement={() => onChange(card, -1)}
      label={t("collection.tracker.tile_label", { number: card.number, name: card.name, count })}
      decrementLabel={t("collection.tracker.decrement_label", { number: card.number, name: card.name })}
    />
  );
});

type TrackerGridProps = {
  /** Base cards matching the current search and show filter; must keep its identity while unchanged. */
  cards: Card[];
  tracker: Tracker;
  /** Changes when the collector changes search or filter; tapped cards are retained only within one key. */
  resetKey: string;
};

export function TrackerGrid({ cards, tracker, resetKey }: TrackerGridProps) {
  const { t } = useTranslation();
  const { counts, change } = tracker;

  const [snapshot, setSnapshot] = useState({ key: resetKey, source: cards, shown: cards });
  let shown = cards;
  if (snapshot.key === resetKey) shown = snapshot.source === cards ? snapshot.shown : retainTouched(snapshot.shown, cards, counts);
  if (snapshot.key !== resetKey || snapshot.source !== cards) setSnapshot({ key: resetKey, source: cards, shown });

  const [limit, setLimit] = useState({ key: resetKey, value: TILE_BATCH });
  if (limit.key !== resetKey) setLimit({ key: resetKey, value: TILE_BATCH });
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = limit.value < shown.length;
  useEffect(() => {
    const node = sentinel.current;
    if (!hasMore || !node) return;
    const observer = new IntersectionObserver(
      ([item]) => item.isIntersecting && setLimit((current) => ({ ...current, value: current.value + TILE_BATCH })),
      { rootMargin: "800px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, limit.value]);

  const sections = groupBySection(shown, t("collection.tracker.no_section"));
  // Track collapsed sections so sections revealed later by search or filter start open.
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const names = sections.map(([name]) => name);

  const [message, setMessage] = useState("");
  const onChange = useCallback<Change>((card, delta) => {
    const next = change(card, delta);
    if (next !== undefined) setMessage(t("collection.tracker.announce", { number: card.number, count: next }));
    return next;
  }, [change, t]);

  const countOf = (card: Card) => counts[card.id] ?? card.userCard?.quantity ?? 0;
  let budget = limit.value;

  return (
    <div className="grid gap-2 pb-6">
      <p className="text-xs text-wax-muted">{t("collection.tracker.hint")}</p>
      <p className="sr-only" role="status" aria-live="polite">{message}</p>
      <Accordion.Root
        type="multiple"
        value={names.filter((name) => !collapsed.includes(name))}
        onValueChange={(open) =>
          setCollapsed([...collapsed.filter((name) => !names.includes(name)), ...names.filter((name) => !open.includes(name))])
        }
        className="grid gap-2"
      >
        {sections.map(([name, sectionCards]) => {
          if (budget <= 0) return null;
          const visible = sectionCards.slice(0, budget);
          budget -= visible.length;
          const owned = sectionCards.filter((card) => countOf(card) > 0).length;
          return (
            <Accordion.Item key={name} value={name} className="group rounded-lg border border-wax-line bg-wax-card">
              <Accordion.Trigger className="min-h-12 gap-3 px-3 text-sm data-[state=open]:text-wax-ink">
                <bdi className="min-w-0 flex-1 truncate">{name}</bdi>
                <span className={`font-mono text-xs font-semibold tabular-nums ${owned === sectionCards.length ? "text-signature-lime-700 dark:text-signature-lime-400" : "text-wax-muted"}`}>
                  {t("collection.tracker.section_progress", { owned, total: sectionCards.length })}
                </span>
              </Accordion.Trigger>
              <Accordion.Content className="px-3 pb-3">
                <div className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2 pt-1 sm:grid-cols-[repeat(auto-fill,minmax(5rem,1fr))]">
                  {visible.map((card) => (
                    <QuickTile key={card.id} card={card} count={countOf(card)} onChange={onChange} />
                  ))}
                </div>
              </Accordion.Content>
            </Accordion.Item>
          );
        })}
      </Accordion.Root>
      {hasMore && <div ref={sentinel} aria-hidden="true" className="h-px" />}
    </div>
  );
}
