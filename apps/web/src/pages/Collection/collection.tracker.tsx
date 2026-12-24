import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import type { Card } from "@tcg/api-contracts";
import { Accordion, Button, ToggleGroup, TrackerTile } from "@tcg/ui-web";
import { groupCards, markerTypes, type CardGroup, type GroupBy } from "@tcg/ui-web/lib";
import { api } from "../../lib/api";

const SAVE_DELAY = 600;
const TILE_BATCH = 240;

type Counts = Record<number, number>;
type Change = (card: Card, delta: 1 | -1) => number | undefined;

// Spares are what a collector offers for swaps. Holding a copy always takes a card off the wanted list;
// only with auto-wanted on does a card at 0 go on it, otherwise `wanted` is omitted and the list is untouched.
const toEntries = (batch: Map<number, number>, autoWanted: boolean) =>
  [...batch].map(([cardId, quantity]) => ({
    cardId,
    quantity,
    offeredQuantity: Math.max(quantity - 1, 0),
    ...((quantity > 0 || autoWanted) && { wanted: quantity === 0 }),
  }));

const entriesPath = (id: string) => `/user-checklists/${encodeURIComponent(id)}/entries`;

const getDetails = async (id: string) =>
  (await api.http.get(`/user-checklists/${encodeURIComponent(id)}/details`)).data.data as {
    version: number;
    autoWanted: boolean;
  };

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
  const autoWanted = useRef(false);
  const saving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback(async (): Promise<void> => {
    clearTimeout(timer.current);
    if (!id || saving.current || !pending.current.size) return;
    saving.current = true;
    const batch = new Map(pending.current);
    pending.current.clear();
    const load = async () => {
      const details = await getDetails(id);
      autoWanted.current = details.autoWanted;
      return (version.current = details.version);
    };
    const send = async () =>
      api.http.patch(entriesPath(id), {
        expectedVersion: version.current ?? (await load()),
        entries: toEntries(batch, autoWanted.current),
      });
    try {
      let response;
      try {
        response = await send();
      } catch (error) {
        // Another tab or the edit page moved the version on; retry once against the latest.
        if ((error as { response?: { status?: number } }).response?.status !== 409) throw error;
        await load();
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
    // The edit page reads lists and version from here; a stale copy saves old lists or conflicts.
    void queryClient.invalidateQueries({ queryKey: ["user-checklist", id] });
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
        body: JSON.stringify({ expectedVersion: version.current, entries: toEntries(pending.current, autoWanted.current) }),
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

  return { counts, change, flush };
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

export type ChecklistKind = "card" | "sticker";
const GROUP_BY_OPTIONS = ["auto", "section", "type"] as const satisfies readonly GroupBy[];
// Sticker albums read by page (team); card sets by subset (base, inserts, autographs).
const DEFAULT_GROUP_BY: Record<ChecklistKind, GroupBy> = { sticker: "section", card: "type" };

/** "Group by" choice, remembered in this browser separately for sticker albums and card sets. */
export function useGroupBy(kind: ChecklistKind = "card") {
  const storageKey = `collection-group-by:${kind}`;
  // Called before the checklist loads, so the kind can change after mount; a choice only applies to its own kind.
  const [choice, setChoice] = useState<{ kind: ChecklistKind; value: GroupBy }>();
  const stored = localStorage.getItem(storageKey);
  const mode = choice?.kind === kind
    ? choice.value
    : GROUP_BY_OPTIONS.find((option) => option === stored) ?? DEFAULT_GROUP_BY[kind];
  const choose = (value: GroupBy) => {
    setChoice({ kind, value });
    localStorage.setItem(storageKey, value);
  };
  return [mode, choose] as const;
}

/** Cards on screen: tapped cards stay in place until search or the filter changes. */
function useShownCards(cards: Card[], resetKey: string, counts: Counts) {
  const [snapshot, setSnapshot] = useState({ key: resetKey, source: cards, shown: cards });
  let shown = cards;
  if (snapshot.key === resetKey) shown = snapshot.source === cards ? snapshot.shown : retainTouched(snapshot.shown, cards, counts);
  if (snapshot.key !== resetKey || snapshot.source !== cards) setSnapshot({ key: resetKey, source: cards, shown });
  return shown;
}

/** How many tiles to mount; grows by a batch as the sentinel nears the viewport. */
function useTileBudget(resetKey: string, total: number) {
  const [limit, setLimit] = useState({ key: resetKey, value: TILE_BATCH });
  if (limit.key !== resetKey) setLimit({ key: resetKey, value: TILE_BATCH });
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = limit.value < total;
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
  return { budget: limit.value, sentinel, hasMore };
}

/** Splits the tile budget across groups in print order, so batches fill the page from the top. */
const budgetGroups = (groups: CardGroup<Card>[], budget: number) => {
  let left = budget;
  return groups.flatMap((group) => {
    if (left <= 0) return [];
    const visible = group.cards.slice(0, left);
    left -= visible.length;
    const ids = new Set(visible.map((card) => card.id));
    const sub = group.sub?.map((item) => ({ group: item, visible: item.cards.filter((card) => ids.has(card.id)) }));
    return [{ group, visible, sub }];
  });
};

const QuickTile = memo(function QuickTile({
  card,
  tag,
  count,
  art,
  onChange,
}: {
  card: Card;
  tag?: string;
  count: number;
  /** The set has card art: tiles turn portrait and show it. */
  art: boolean;
  onChange: Change;
}) {
  const { t } = useTranslation();
  const name = tag ? `${card.name} (${tag})` : card.name;
  return (
    <TrackerTile
      number={card.number}
      name={card.name}
      tag={tag}
      image={art ? card.thumbnailUrl ?? card.imageUrl ?? null : undefined}
      count={count}
      onIncrement={() => onChange(card, 1)}
      onDecrement={() => onChange(card, -1)}
      label={t("collection.tracker.tile_label", { number: card.number, name, count })}
      decrementLabel={t("collection.tracker.decrement_label", { number: card.number, name })}
    />
  );
});

type TileContext = { countOf: (card: Card) => number; tagOf: (card: Card) => string | undefined; onChange: Change; art: boolean };

function TileGrid({ cards, tiles }: { cards: Card[]; tiles: TileContext }) {
  return (
    <div
      data-tour="card-tiles"
      className={tiles.art
        ? "grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2 pt-1 sm:grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]"
        : "grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2 pt-1 sm:grid-cols-[repeat(auto-fill,minmax(5rem,1fr))]"}
    >
      {cards.map((card) => (
        <QuickTile key={card.id} card={card} tag={tiles.tagOf(card)} count={tiles.countOf(card)} art={tiles.art} onChange={tiles.onChange} />
      ))}
    </div>
  );
}

function GroupProgress({ cards, countOf }: { cards: Card[]; countOf: TileContext["countOf"] }) {
  const { t } = useTranslation();
  const owned = cards.filter((card) => countOf(card) > 0).length;
  const done = owned === cards.length;
  return (
    <span className={`font-mono text-xs font-semibold tabular-nums ${done ? "text-signature-lime-700 dark:text-signature-lime-400" : "text-wax-muted"}`}>
      {t("collection.tracker.section_progress", { owned, total: cards.length })}
    </span>
  );
}

type BudgetedGroup = ReturnType<typeof budgetGroups>[number];

function GroupPanel({ entry, tiles }: { entry: BudgetedGroup; tiles: TileContext }) {
  const { group, visible, sub } = entry;
  return (
    <Accordion.Item value={group.key} className="group rounded-lg border border-wax-line bg-wax-card">
      <Accordion.Trigger className="min-h-12 gap-3 px-3 text-sm data-[state=open]:text-wax-ink">
        <bdi className="min-w-0 flex-1 truncate">{group.label}</bdi>
        <GroupProgress cards={group.cards} countOf={tiles.countOf} />
      </Accordion.Trigger>
      <Accordion.Content className="px-3 pb-3">
        {sub ? (
          <div className="grid gap-4">
            {sub.filter((item) => item.visible.length > 0).map((item) => (
              <section key={item.group.key} aria-label={item.group.label} className="grid gap-1.5">
                <h4 className="flex items-center justify-between gap-3 border-b border-wax-line pb-1 text-xs font-semibold text-wax-ink">
                  <bdi className="min-w-0 truncate">{item.group.label}</bdi>
                  <GroupProgress cards={item.group.cards} countOf={tiles.countOf} />
                </h4>
                <TileGrid cards={item.visible} tiles={tiles} />
              </section>
            ))}
          </div>
        ) : (
          <TileGrid cards={visible} tiles={tiles} />
        )}
      </Accordion.Content>
    </Accordion.Item>
  );
}

export function GroupByControl({ value, onChange }: { value: GroupBy; onChange: (value: GroupBy) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next as GroupBy)}
      aria-label={t("collection.tracker.group_by")}
      className="inline-flex gap-1 rounded-md bg-wax-input p-1"
    >
      {GROUP_BY_OPTIONS.map((option) => (
        <ToggleGroup.Item key={option} value={option} className="min-h-11 px-3 text-xs whitespace-nowrap">
          {t(`collection.tracker.group.${option}`)}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

type TrackerGridProps = {
  /** Base cards matching the current search and show filter; must keep its identity while unchanged. */
  cards: Card[];
  tracker: Tracker;
  /** Changes when the collector changes search or filter; tapped cards are retained only within one key. */
  resetKey: string;
  /** Grouping, chosen in the page toolbar. */
  mode: GroupBy;
};

export function TrackerGrid({ cards, tracker, resetKey, mode }: TrackerGridProps) {
  const { t } = useTranslation();
  const { counts, change } = tracker;
  const shown = useShownCards(cards, resetKey, counts);
  const { budget, sentinel, hasMore } = useTileBudget(`${resetKey}|${mode}`, shown.length);

  const labels = { noSection: t("collection.tracker.no_section"), mainSet: t("collection.tracker.main_set") };
  const groups = useMemo(() => groupCards(shown, mode, labels), [shown, mode, labels.noSection, labels.mainSet]);
  const markers = useMemo(() => (mode === "type" ? new Set<string>() : markerTypes(shown)), [shown, mode]);
  // Same rule as the storefront album: once any card in the set has art, every tile shows the art layout.
  const art = useMemo(() => cards.some((card) => card.imageUrl), [cards]);
  // Track collapsed groups so groups revealed later by search or filter start open.
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const keys = groups.map((group) => group.key);

  const [message, setMessage] = useState("");
  const onChange = useCallback<Change>((card, delta) => {
    const next = change(card, delta);
    if (next === undefined) return next;
    const announce = t("collection.tracker.announce", { number: card.number, count: next });
    setMessage(announce);
    // One toast for the latest tap; a mistaken tap while scrolling is one click to reverse.
    toast(
      (item) => (
        <span className="flex items-center gap-3">
          <bdi>{announce}</bdi>
          <Button type="button" size="sm" variant="outline" onClick={() => {
            const undone = change(card, delta === 1 ? -1 : 1);
            if (undone !== undefined) setMessage(t("collection.tracker.announce", { number: card.number, count: undone }));
            toast.dismiss(item.id);
          }}>
            {t("collection.tracker.undo")}
          </Button>
        </span>
      ),
      { id: "tracker-undo", duration: 4000 },
    );
    return next;
  }, [change, t]);

  const tiles: TileContext = {
    countOf: (card) => counts[card.id] ?? card.userCard?.quantity ?? 0,
    tagOf: (card) => {
      const type = card.type?.trim();
      return type && markers.has(type) ? type : undefined;
    },
    onChange,
    art,
  };

  return (
    <div className="grid gap-2 pb-6">
      <p className="text-xs text-wax-muted">{t("collection.tracker.hint")}</p>
      <p className="sr-only" role="status" aria-live="polite">{message}</p>
      <Accordion.Root
        type="multiple"
        value={keys.filter((key) => !collapsed.includes(key))}
        onValueChange={(open) =>
          setCollapsed([...collapsed.filter((key) => !keys.includes(key)), ...keys.filter((key) => !open.includes(key))])
        }
        className="grid gap-2"
      >
        {budgetGroups(groups, budget).map((entry) => (
          <GroupPanel key={entry.group.key} entry={entry} tiles={tiles} />
        ))}
      </Accordion.Root>
      {hasMore && <div ref={sentinel} aria-hidden="true" className="h-px" />}
    </div>
  );
}
