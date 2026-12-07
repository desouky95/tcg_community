import { useCategories, useChecklistPages } from "@tcg/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { useLocalStorage } from "react-use";
import { useDebounce } from "use-debounce";

export type CatalogueFilterValues = {
  sort: string;
  type: string | null;
  yearFrom: string | null;
  yearTo: string | null;
  category: string | null;
};
export const DEFAULT_FILTERS: CatalogueFilterValues = { sort: "newest", type: null, yearFrom: null, yearTo: null, category: null };

export const useDashboard = () => {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useLocalStorage<"grid" | "list">(
    "viewMode",
    "grid",
  );
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const currentCategory = searchParams.get("category");
  const [debouncedQuery] = useDebounce(query, 400);
  const urlQuery = searchParams.get("q") || "";

  // Keep ?q= in step with the search box so a shared or reloaded link shows the same results.
  useEffect(() => {
    if (urlQuery === debouncedQuery) return;
    setSearchParams(
      (params) => {
        if (debouncedQuery) params.set("q", debouncedQuery);
        else params.delete("q");
        return params;
      },
      { preventScrollReset: true, replace: true },
    );
  }, [debouncedQuery, urlQuery, setSearchParams]);
  const filters: CatalogueFilterValues = {
    sort: searchParams.get("sort") ?? "newest",
    type: searchParams.get("type"),
    yearFrom: searchParams.get("year_from"),
    yearTo: searchParams.get("year_to"),
    category: currentCategory,
  };
  const activeFilterCount =
    Number(filters.sort !== "newest") +
    Number(Boolean(filters.type)) +
    Number(Boolean(filters.yearFrom || filters.yearTo));

  const {
    data,
    isLoading,
    isFetching,
    isError: catalogueError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useChecklistPages({
    withParams: true,
    query: {
      q: debouncedQuery,
      category: currentCategory,
      sort: filters.sort,
      type: filters.type,
      year_from: filters.yearFrom,
      year_to: filters.yearTo,
    },
  });
  const checklists = useMemo(() => data?.pages.flatMap((page) => page.data) ?? [], [data]);
  const total = data?.pages[0]?.meta?.total ?? checklists.length;

  const { data: categories } = useCategories();

  // Writes every filter in one URL update, so a multi-option change triggers a single fetch.
  const applyFilters = (next: Partial<CatalogueFilterValues>) => {
    const values: Record<string, string | null | undefined> = {
      sort: next.sort === undefined ? undefined : next.sort === "newest" ? null : next.sort,
      type: next.type,
      year_from: next.yearFrom,
      year_to: next.yearTo,
      category: next.category,
    };
    setSearchParams(
      (params) => {
        for (const [key, value] of Object.entries(values)) {
          if (value === undefined) continue;
          if (value) params.set(key, value);
          else params.delete(key);
        }
        return params;
      },
      { preventScrollReset: true, replace: true },
    );
  };
  const handleCategorySelect = (category: string | null) => applyFilters({ category });

  const categorySelected = useMemo(() => {
    const flatCategories = categories?.data.flatMap((c) => [
      c,
      ...c.children.map((_) => ({ ..._, parent: c })),
    ]);
    const cat = flatCategories?.find((c) => c.slug === currentCategory);
    if (!cat) return;
    return {
      category: cat?.slug,
      parent: cat.parent?.slug,
    };
  }, [categories?.data, currentCategory]);

  const clear = () => {
    setQuery("");
    setSearchParams("");
  };

  return {
    t,
    categories,
    checklists,
    total,
    loadMore: () => fetchNextPage(),
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    // Background refetch after a filter change, while the previous results stay on screen.
    isUpdating: isFetching && !isLoading && !isFetchingNextPage,
    catalogueError,
    filters,
    activeFilterCount,
    applyFilters,
    setViewMode,
    viewMode: viewMode || "grid",
    categorySelected,
    handleCategorySelect,
    query,
    setQuery,
    clear,
  };
};
