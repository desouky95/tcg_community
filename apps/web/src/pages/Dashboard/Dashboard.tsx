import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, SlidersHorizontal, X } from "lucide-react";
import {
  Button,
  ChecklistCard,
  Dialog,
  IconButton,
  ChecklistListItem,
  CountPill,
  EmptyStatePanel,
  LoadingGrid,
  SearchBox,
  ViewToggle,
  type LinkComponent,
} from "@tcg/ui-web";
import Layout from "../../components/Layout";
import useStore from "../../store/useStore";
import { DEFAULT_FILTERS, useDashboard, type CatalogueFilterValues } from "./dashboard.hook";
import { CatalogueFilters } from "./CatalogueFilters";
import { useOnboardingTour } from "../../components/onboarding/useOnboardingTour";

const RouterLink = Link as unknown as LinkComponent;
const DEFAULT_KEY = JSON.stringify(DEFAULT_FILTERS);

const chip =
  "focus-ring inline-flex min-h-11 max-w-64 shrink-0 items-center whitespace-nowrap rounded-md border px-3.5 py-1.5 text-sm font-semibold transition-colors";
const chipState = (active: boolean) =>
  active
    ? "border-wax-ink bg-wax-ink text-background"
    : "border-wax-line text-wax-muted hover:border-wax-ink hover:text-wax-ink";

export function Dashboard() {
  const {
    categories,
    checklists,
    total,
    loadMore,
    hasNextPage,
    isFetchingNextPage,
    categorySelected,
    handleCategorySelect,
    isLoading,
    isUpdating,
    catalogueError,
    filters,
    activeFilterCount,
    applyFilters,
    setViewMode,
    t,
    viewMode,
    query,
    setQuery,
    clear,
  } = useDashboard();

  const isSignedIn = useStore((state) => Boolean(state.user));
  const [sheetOpen, setSheetOpen] = useState(false);
  useOnboardingTour("desk", !isLoading);
  const labels = { cardSet: t("dashboard.card_set"), stickerSet: t("dashboard.sticker_set"), cards: t("dashboard.cards") };
  const totalText = total.toLocaleString(document.documentElement.lang || undefined);
  const activeParent = categories?.data.find(
    (cat) => categorySelected?.category === cat.slug || categorySelected?.parent === cat.slug,
  );

  const activeSub = activeParent?.children.find((sub) => sub.slug === categorySelected?.category);
  // Filters are a draft until the collector presses Apply, so several options change in one go.
  const appliedKey = JSON.stringify(filters);
  const [draft, setDraft] = useState<CatalogueFilterValues>(filters);
  const [draftBase, setDraftBase] = useState(appliedKey);
  if (draftBase !== appliedKey) {
    // The URL changed (chip, breadcrumb, Apply): start the draft over from what is applied.
    setDraftBase(appliedKey);
    setDraft(filters);
  }
  const isDirty = JSON.stringify(draft) !== appliedKey;
  const isDefault = JSON.stringify(draft) === DEFAULT_KEY;
  const apply = () => {
    applyFilters(draft);
    setSheetOpen(false);
  };
  // Reset applies at once and, like Apply, closes the mobile sheet to show the results.
  const reset = () => {
    setDraft(DEFAULT_FILTERS);
    applyFilters(DEFAULT_FILTERS);
    setSheetOpen(false);
  };
  const openSheet = (open: boolean) => {
    setDraft(filters);
    setSheetOpen(open);
  };
  const filterProps = {
    draft,
    onChange: (next: Partial<CatalogueFilterValues>) => setDraft((current) => ({ ...current, ...next })),
    categories: categories?.data ?? [],
  };
  const footerButtons = (
    <>
      <Button variant="outline" tone="primary" className="shrink-0 whitespace-nowrap" onClick={reset} disabled={isDefault && appliedKey === DEFAULT_KEY}>
        {t("dashboard.reset_filters")}
      </Button>
      <Button className="min-w-0 flex-1" onClick={apply} disabled={!isDirty}>
        {t("dashboard.apply_filters")}
      </Button>
    </>
  );

  // Bring the active chips into view, e.g. after a breadcrumb deep link to a far-right category.
  const filtersRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Scroll each chip row on its own: back-to-back smooth scrollIntoView calls cancel each other.
    filtersRef.current?.querySelectorAll('[aria-pressed="true"]').forEach((chip) => {
      const row = chip.parentElement!;
      const c = chip.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      // Keep the chip clear of the 2.5rem edge fade on both sides.
      const fade = 40;
      const delta = c.left < r.left + fade ? c.left - r.left - fade : c.right > r.right - fade ? c.right - r.right + fade : 0;
      if (delta) row.scrollBy({ left: delta, behavior: "instant" });
    });
  }, [categorySelected?.category, activeParent?.slug]);

  // Once the search bar pins, it slides in to line up with the results column (desktop only).
  const stuckSentinelRef = useRef<HTMLDivElement>(null);
  const [searchStuck, setSearchStuck] = useState(false);
  useEffect(() => {
    const sentinel = stuckSentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) =>
      setSearchStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Load the next page when the "Load more" button nears the viewport; the button stays for keyboard users.
  const loadMoreRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const button = loadMoreRef.current;
    if (!button || !hasNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && !isFetchingNextPage && loadMore(),
      { rootMargin: "600px 0px" },
    );
    observer.observe(button);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, loadMore]);

  return (
    <Layout>
      <div className="wax-workspace-view">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-5 pt-4">
          <div>
            <h1 className="font-display text-3xl font-bold leading-[1.05] tracking-[-0.03em] text-wax-ink md:text-4xl">
              {t("dashboard.catalogue_title")}
            </h1>
            <p className="mt-2 text-wax-muted">
              <strong className="font-display tabular-nums text-wax-ink">{totalText}</strong>{" "}
              {t("dashboard.collection_count")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {isSignedIn && <Link
              to="/my-collections"
              className="focus-ring inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-wax-ink underline decoration-accent-500 decoration-2 underline-offset-4 hover:decoration-wax-ink"
            >
              {t("dashboard.my_collections")}
              <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Link>}
            <ViewToggle
              value={viewMode}
              onChange={setViewMode}
              labels={{ grid: t("checklists.view_grid"), list: t("checklists.view_list") }}
            />
          </div>
        </header>

        <div ref={stuckSentinelRef} aria-hidden="true" />
        <div
          ref={filtersRef}
          className={`sticky top-0 z-10 -mx-1 border-y border-wax-line bg-background/95 px-1 py-3 backdrop-blur-sm motion-safe:transition-[margin] motion-safe:duration-300 motion-safe:ease-standard ${
            searchStuck ? "lg:ms-[calc(15rem+1.75rem)] xl:ms-[calc(17rem+1.75rem)]" : ""
          }`}
        >
          <div className="flex gap-2" data-tour="search">
            <SearchBox
              id="catalogue-search"
              value={query || ""}
              onChange={setQuery}
              label={t("common.search")}
              placeholder={t("common.search")}
            />
            <Button
              variant="outline"
              tone="primary"
              onClick={() => openSheet(true)}
              aria-label={activeFilterCount ? t("dashboard.filters_active", { count: activeFilterCount }) : t("dashboard.filters")}
              className="relative min-w-control shrink-0 px-3 lg:hidden"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t("dashboard.filters")}</span>
              {activeFilterCount > 0 && (
                <CountPill aria-hidden="true" className="absolute -end-2 -top-2 min-h-5 min-w-5 bg-primary-500 px-1 text-utility text-primary-50">
                  {activeFilterCount}
                </CountPill>
              )}
            </Button>
          </div>
          <nav
            data-tour="categories"
            aria-label={t("dashboard.categories")}
            className="mt-3 flex gap-2 overflow-x-auto pb-1 pe-10 [scrollbar-width:thin] [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] lg:hidden rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-2.5rem),transparent)]"
          >
            <button type="button" aria-pressed={!categorySelected} onClick={() => handleCategorySelect(null)} className={`${chip} ${chipState(!categorySelected)}`}>
              {t("dashboard.all")}
            </button>
            {categories?.data.map((cat) => {
              const active = activeParent?.slug === cat.slug;
              return (
                <button key={cat.id} type="button" aria-pressed={active} onClick={() => handleCategorySelect(cat.slug)} className={`${chip} ${chipState(active)}`}>
                  <bdi className="min-w-0 truncate">{cat.name}</bdi>
                </button>
              );
            })}
          </nav>
          {/* Only while a category with subcategories is chosen, so the bar stays short otherwise. */}
          {activeParent && activeParent.children.length > 0 && (
            <nav
              aria-label={t("dashboard.subcategory")}
              className="mt-1 flex gap-1 overflow-x-auto pb-1 pe-10 [scrollbar-width:thin] [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] lg:hidden rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-2.5rem),transparent)]"
            >
              {activeParent.children.map((sub) => {
                const active = activeSub?.slug === sub.slug;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleCategorySelect(active ? activeParent.slug : sub.slug)}
                    className={`focus-ring inline-flex min-h-11 max-w-64 shrink-0 items-center whitespace-nowrap rounded-md px-3 text-sm transition-colors ${
                      active ? "bg-primary-500/10 font-bold text-wax-ink" : "text-wax-muted hover:text-wax-ink"
                    }`}
                  >
                    <bdi className="min-w-0 truncate">{sub.name}</bdi>
                  </button>
                );
              })}
            </nav>
          )}
          <div aria-hidden={!isUpdating} className={`absolute inset-x-0 -bottom-px h-0.5 origin-[0] bg-primary-500 transition-opacity rtl:origin-[100%] ${isUpdating ? "opacity-100 motion-safe:animate-pulse" : "opacity-0"}`} />
          <p aria-live="polite" className="sr-only">{isUpdating ? t("dashboard.updating") : ""}</p>
        </div>

        <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[17rem_minmax(0,1fr)]">
          <aside data-tour="categories" aria-labelledby="catalogue-filters-title" className="hidden lg:block">
            <div className="sticky top-2 flex max-h-[calc(100dvh-0.5rem-4.5rem-env(safe-area-inset-bottom))] flex-col pt-4 xl:max-h-[calc(100dvh-0.5rem)]">
              <h2 id="catalogue-filters-title" className="mb-4 shrink-0 font-display text-lg font-bold text-wax-ink">
                {t("dashboard.filters_title")}
              </h2>
              <CatalogueFilters {...filterProps} fill />
              <div className="mt-4 flex shrink-0 gap-2 border-t border-wax-line py-3">
                {footerButtons}
              </div>
            </div>
          </aside>

          <section data-tour="catalogue-results" aria-labelledby="catalogue-results-title" className={`pt-6 transition-opacity ${isUpdating ? "opacity-60" : ""}`}>
            <h2 id="catalogue-results-title" className="sr-only">
              {totalText} {t("dashboard.collection_count")}
            </h2>
            {isLoading ? (
              <LoadingGrid label={t("dashboard.catalogue_loading")} />
            ) : catalogueError ? (
              <p role="alert" className="py-6 text-wax-muted">{t("dashboard.catalogue_error")}</p>
            ) : checklists.length === 0 ? (
              <EmptyStatePanel
                title={t("dashboard.no_results")}
                action={
                  <Button variant="outline" tone="primary" onClick={clear}>
                    {t("dashboard.clear")}
                  </Button>
                }
              />
            ) : viewMode === "grid" ? (
              // rem-based columns: enlarged text drops the grid to fewer columns instead of crushing titles.
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] items-stretch gap-3 md:grid-cols-[repeat(auto-fill,minmax(min(100%,12.5rem),1fr))] md:gap-4">
                {checklists.map((list) => (
                  <ChecklistCard key={list.id} compact checklist={list} href={`/collection/${list.slug}`} Link={RouterLink} labels={labels} />
                ))}
              </div>
            ) : (
              <div className="grid gap-3">
                {checklists.map((list) => (
                  <ChecklistListItem key={list.id} checklist={list} href={`/collection/${list.slug}`} Link={RouterLink} labels={labels} />
                ))}
              </div>
            )}
            {hasNextPage && (
              <div className="flex justify-center py-8">
                <Button ref={loadMoreRef} variant="outline" tone="primary" onClick={loadMore} disabled={isFetchingNextPage}>
                  {isFetchingNextPage ? t("dashboard.loading_more") : t("dashboard.load_more")}
                </Button>
              </div>
            )}
          </section>
        </div>
      </div>

      <Dialog.Root open={sheetOpen} onOpenChange={openSheet}>
        <Dialog.Content
          aria-describedby={undefined}
          className="inset-x-0 bottom-0 left-0 top-auto flex max-h-[88dvh] w-full translate-x-0 translate-y-0 flex-col rounded-none rounded-t-xl border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div className="flex items-center justify-between gap-3 border-b border-wax-line px-5 py-3">
            <Dialog.Title className="text-lg font-bold">{t("dashboard.filters_title")}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton aria-label={t("common.close")} variant="ghost" className="min-h-11 min-w-11">
                <X aria-hidden="true" className="size-4" />
              </IconButton>
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 py-5">
            <CatalogueFilters {...filterProps} />
          </div>
          <div className="flex gap-3 border-t border-wax-line px-5 py-3">{footerButtons}</div>
        </Dialog.Content>
      </Dialog.Root>
    </Layout>
  );
}
