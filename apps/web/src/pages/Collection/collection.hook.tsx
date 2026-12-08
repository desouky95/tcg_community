import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Card } from "@tcg/api-contracts";
import { api } from "../../lib/api";
import useStore from "../../store/useStore";
import { useMemo, useState } from "react";
import { saveAs } from "file-saver";
import toast from "react-hot-toast";
import {
  type SortingState,
  type ColumnFiltersState,
} from "@tanstack/react-table";
import { useCollectionPageApis } from "./collection.api";
import { useChecklistCards } from "@tcg/react-query";
import { useCollectionTable } from "./collection.table";
import { useDebounceFn } from "@reactuses/core";
import { useQuickTracker } from "./collection.tracker";

export const SHOW_OPTIONS = ["all", "owned", "missing", "spares"] as const;
export type Show = (typeof SHOW_OPTIONS)[number];

const isOwned = (card: Card) => (card.userCard?.quantity ?? 0) > 0;
const matchesShow = (card: Card, show: Show) =>
  show === "all" ||
  (show === "owned" && isOwned(card)) ||
  (show === "missing" && !isOwned(card)) ||
  (show === "spares" && (card.userCard?.duplicates ?? 0) > 0);

// Quick-tap counts override the server quantities until the refreshed card list arrives.
const countProgress = (cards: Card[], counts: Record<number, number>) => {
  const quantities = cards.map((card) => counts[card.id] ?? card.userCard?.quantity ?? 0);
  return {
    total: cards.length,
    owned: quantities.filter((quantity) => quantity > 0).length,
    spares: quantities.filter((quantity) => quantity > 1).length,
    spareCopies: quantities.reduce((sum, quantity) => sum + Math.max(quantity - 1, 0), 0),
  };
};

const useStartTracking = (id?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.http.post(`/user-checklists/${id}/start`),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["collection-summaries"] }),
        queryClient.invalidateQueries({ queryKey: ["checklists", "cards", id] }),
      ]),
  });
};

const useShowFilter = (isTracking: boolean) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const showParam = searchParams.get("show") as Show | null;
  const show: Show = isTracking && showParam && SHOW_OPTIONS.includes(showParam) ? showParam : "all";
  const setShow = (value: Show) =>
    setSearchParams(
      (params) => {
        if (value === "all") params.delete("show");
        else params.set("show", value);
        return params;
      },
      { replace: true },
    );
  return { show, setShow };
};

// Totals come from the unfiltered list (search empty) and stay fixed while searching.
const useProgress = (cards: Card[], unfilteredSource: unknown, counts: Record<number, number>) => {
  const [baseCards, setBaseCards] = useState<Card[]>();
  const [progressSource, setProgressSource] = useState<unknown>();
  if (unfilteredSource && unfilteredSource !== progressSource) {
    setProgressSource(unfilteredSource);
    setBaseCards(cards.filter((card) => !card.variant && card.status !== "archived"));
  }
  return useMemo(() => baseCards && countProgress(baseCards, counts), [baseCards, counts]);
};

type CollectionData = ReturnType<typeof useCollectionPageApis>["collection"];

const useCollectionSummary = (collection: CollectionData) =>
  useMemo(() => {
    const { category, subcategory } = collection ?? {};
    const categories = new Map<string, { name: string; slug: string }>();
    for (const item of [category?.parent, category, subcategory]) {
      if (item?.name && item.slug) categories.set(item.slug, item);
    }
    return {
      stats: {
        cards: collection?.totalCards ?? 0,
        wanted: collection?.needs ?? 0,
        held: collection?.holds ?? 0,
        offered: collection?.offers ?? 0,
      },
      breadcrumb: [...categories.values()],
    };
  }, [collection]);

export const useCollectionPage = () => {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { collection, download, isLoading } = useCollectionPageApis(
    id!,
  );
  const currentUser = useStore((state) => state.user);
  const [queryUI, setQueryUI] = useState<string>("");
  const [query, setQuery] = useState<string>("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const { run } = useDebounceFn((value) => {
    setQuery(value);
  }, 500);

  const {
    data: cardsData,
    isLoading: isLoadingCards,
    isFetching: isRefreshingCards,
    isError: hasCardsError,
    refetch: retryCards,
    isPlaceholderData,
  } = useChecklistCards(id, {
    withParams: true,
    query: {
      search: query,
      sort:
        sorting.length == 0
          ? ""
          : `${sorting[0].desc ? "-" : ""}${sorting[0].id}`,
      // query : query[0].value
    },
  });
  const cards = useMemo(() => cardsData?.data ?? [], [cardsData?.data]);
  // userCard is present whenever the API returns the signed-in user's own quantities.
  const isCollector = Boolean(currentUser);

  // The cards response says whether the signed-in collector has started this checklist.
  const isTracking = isCollector && Boolean((cardsData?.meta as { tracking?: boolean } | undefined)?.tracking);
  const startTracking = useStartTracking(id);
  const { show, setShow } = useShowFilter(isTracking);
  const tracker = useQuickTracker(id);
  const progress = useProgress(cards, !query && !isPlaceholderData ? cardsData : undefined, tracker.counts);

  const shownCards = useMemo(
    () => (show === "all" ? cards : cards.filter((card) => matchesShow(card, show))),
    [cards, show],
  );

  const table = useCollectionTable({
    data: shownCards,
    visibleColumns: { mine: isTracking },
    filters,
    sorting,
    onSortingChange: (updater) => {
      setSorting(updater);
    },

    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater);
    },
    query: queryUI,
    onGlobalFilterChange(updater) {
      setQueryUI(updater);
      run(updater);
    },
  });

  const { stats, breadcrumb } = useCollectionSummary(collection);

  const resetFilters = () => {
    setQueryUI("");
    setQuery("");
    setSorting([]);
    setColumnFilters([]);
    setShow("all");
  };

  const handleDownloadExcel = async () => {
    if (!isTracking) {
      download(undefined, {
        onSuccess(data) {
          const blob = new Blob([data], { type: "application/vnd.ms-excel" });
          saveAs(blob, `${collection?.slug}.xlsx`);
        },
      });
      return;
    }
    // A collector gets their own quantities; save pending taps first so the file matches the grid.
    try {
      // shortcut: flush returns early while a save is in flight, so a tap from the last ~1s may miss the file.
      await tracker.flush();
      const response = await api.http.get(`/user-checklists/${encodeURIComponent(id!)}/export`, { responseType: "blob" });
      saveAs(response.data, `${collection?.slug ?? id}-collection.xlsx`);
    } catch {
      toast.error(t("collection.download_error"));
    }
  };

  return {
    t,
    direction: i18n.dir(),
    language: i18n.language,
    cardsData: shownCards,
    isCollector,
    isTracking,
    startTracking,
    tracker,
    progress,
    show,
    setShow,
    id,
    collection,
    isLoading,
    currentUser,
    query: queryUI,
    filters,
    stats,
    resetFilters,
    handleDownloadExcel,
    cards,
    breadcrumb,
    table,
    sorting,
    meta: cardsData?.meta,
    isLoadingCards,
    isRefreshingCards,
    hasCardsError,
    retryCards,
  };
};
