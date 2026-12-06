import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import useStore from "../../store/useStore";
import { useMemo, useState } from "react";
import { saveAs } from "file-saver";
import {
  type SortingState,
  type ColumnFiltersState,
} from "@tanstack/react-table";
import { useCollectionPageApis } from "./collection.api";
import { useChecklistCards } from "@tcg/react-query";
import { useCollectionTable } from "./collection.table";
import { useDebounceFn } from "@reactuses/core";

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

  const table = useCollectionTable({
    data: cardsData?.data ?? [],
    // The API only attaches userCard for collectors (not admins); hide "Mine" when absent.
    visibleColumns: { mine: cards.some((card) => "userCard" in card) },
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

  const stats = useMemo(
    () => ({
      cards: collection?.totalCards ?? 0,
      wanted: collection?.needs ?? 0,
      held: collection?.holds ?? 0,
      offered: collection?.offers ?? 0,
    }),
    [collection],
  );

  const resetFilters = () => {
    setQueryUI("");
    setQuery("");
    setSorting([]);
    setColumnFilters([]);
  };

  const handleDownloadExcel = () => {
    download(undefined, {
      onSuccess(data) {
        const blob = new Blob([data], { type: "application/vnd.ms-excel" });
        saveAs(blob, `${collection?.slug}.xlsx`);
      },
    });
  };

  const breadcrumb = useMemo(() => {
    const { category, subcategory } = collection ?? {};
    const categories = new Map<string, { name: string; slug: string }>();
    for (const item of [category?.parent, category, subcategory]) {
      if (item?.name && item.slug) categories.set(item.slug, item);
    }
    return [...categories.values()];
  }, [collection]);

  return {
    t,
    direction: i18n.dir(),
    language: i18n.language,
    cardsData,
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
