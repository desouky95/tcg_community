import { useCategories, useChecklists } from "@tcg/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { useLocalStorage } from "react-use";
import { useDebounce } from "use-debounce";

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
  const { data: checklists = [], isLoading, isError: catalogueError } = useChecklists({
    withParams: true,
    query: {
      q: debouncedQuery,
      category: currentCategory,
    },
  });

  const { data: categories } = useCategories();

  const handleCategorySelect = (cat: string | null) => {
    setSearchParams(
      (params) => {
        if (cat) params.set("category", cat);
        else params.delete("category");
        return params;
      },
      { preventScrollReset: true, replace: true },
    );
  };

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
    isLoading,
    catalogueError,
    setViewMode,
    viewMode: viewMode || "grid",
    categorySelected,
    handleCategorySelect,
    query,
    setQuery,
    clear,
  };
};
