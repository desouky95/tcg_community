import { memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  Edit3,
  FileSpreadsheet,
} from "lucide-react";

import {
  Button,
  DataTable,
  EmptyStatePanel,
  Input,
  PublicShell,
  Skeleton,
  TextLink,
  buttonStyles,
} from "@tcg/ui-web";
import Layout from "../../components/Layout";

import { useCollectionPage } from "./collection.hook";
import { centeredColumns, type useCollectionTable } from "./collection.table";
import { useMotionValueEvent, useScroll } from "motion/react";
import useStore from "../../store/useStore";

export function Collection() {
  const {
    currentUser,
    resetFilters,
    t,
    direction,
    stats,
    collection,
    isLoading,
    query,
    handleDownloadExcel,
    id,
    breadcrumb,
    table,
    isLoadingCards,
    isRefreshingCards,
    hasCardsError,
    retryCards,
    cardsData,
    language,
  } = useCollectionPage();

  const { scrollY } = useScroll();
  const setShow = useStore((s) => s.setHideHeader);

  useMotionValueEvent(scrollY, "change", (current) => {
    const previous = scrollY.getPrevious() ?? 0;
    setShow(current > previous && current > 150);
  });

  if (isLoading) {
    return (
      <PublicShell>
        <main
          className="wax-collection-page wax-collection-loading"
          aria-label={t("collection.loading")}
        >
          <Skeleton className="mb-12 h-24 max-w-xl" />
          <Skeleton className="h-105" />
        </main>
      </PublicShell>
    );
  }

  if (!collection) {
    return (
      <PublicShell>
        <main className="mx-auto min-h-[70dvh] max-w-3xl border-0 px-5 py-section">
          <EmptyStatePanel
            title={t("collection.not_found")}
            description={t("collection.not_found_description")}
            action={
              <Link to="/dashboard" className={buttonStyles()}>
                {t("collection.browse_catalogues")}
              </Link>
            }
          />
        </main>
      </PublicShell>
    );
  }

  return (
    <Layout>
      <div className="wax-collection-page pb-0">
        <nav aria-label={t("collection.breadcrumb")}>
          <ol role="list" className="flex list-none flex-wrap items-center gap-x-2 px-0 text-sm text-wax-muted wrap-anywhere [&>li]:flex [&>li]:min-h-8 [&>li]:min-w-0 [&>li]:items-center [&>li]:gap-2 [&_a]:rounded-sm [&_a]:py-1 [&_a:hover]:text-wax-red [&_a:hover]:underline [&_svg]:size-3.5 [&_svg]:shrink-0 rtl:[&_svg]:rotate-180">
            <li>
              <Link to="/dashboard" className="focus-ring">
                {t("collection.catalogues")}
              </Link>
            </li>
            {breadcrumb.map(({ name, slug }) => (
              <li key={slug}>
                <ChevronRight aria-hidden="true" />
                <Link to={`/s/${encodeURIComponent(slug)}`} className="focus-ring">
                  <bdi>{name}</bdi>
                </Link>
              </li>
            ))}
            <li aria-current="page" className="font-semibold text-wax-ink">
              <ChevronRight aria-hidden="true" />
              <bdi>{collection.name}</bdi>
            </li>
          </ol>
        </nav>

        <header className="wax-collection-header grid items-stretch gap-2.5 bg-background py-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-start md:gap-x-4 md:gap-y-2 lg:py-3">
          <div className="min-w-0 self-center">
            <p className="mb-0.5 font-mono text-[0.6875rem] font-bold tracking-[0.08em] text-wax-red uppercase">
              <bdi>{collection.category?.name}</bdi> - <bdi>{collection.year}</bdi>
            </p>
            <h1 className="max-w-3xl text-xl leading-tight tracking-tight wrap-break-word text-wax-ink sm:text-2xl lg:text-3xl">
              <bdi>{collection.name}</bdi>
            </h1>
          </div>

          <div className="flex min-w-0 items-start gap-3 md:justify-end">
            {collection.coverImageUrl && (
              <div className="hidden aspect-2/3 w-14 shrink-0 overflow-hidden border border-wax-line bg-wax-input md:block lg:w-16">
                <img
                  src={collection.coverImageUrl}
                  alt=""
                  className="size-full object-cover"
                />
              </div>
            )}

            <div
              className={`wax-collection-actions grid min-w-0 flex-1 gap-2 md:flex-none ${currentUser ? "grid-cols-2" : "grid-cols-1"}`}
            >
              <Button
                className="w-full whitespace-nowrap md:w-auto"
                size="sm"
                variant="outline"
                tone="success"
                type="button"
                onClick={handleDownloadExcel}
                aria-label={t("collection.download_checklist")}
              >
                <FileSpreadsheet aria-hidden="true" />
                <span className="lg:hidden">{t("collection.download")}</span>
                <span className="hidden lg:inline">{t("collection.download_checklist")}</span>
              </Button>
              {currentUser && (
                <Button
                  asChild
                  className="w-full whitespace-nowrap md:w-auto"
                  size="sm"
                >
                  <Link to={`/collection/${id}/edit`} aria-label={t("collection.edit_my_list")}>
                    <Edit3 aria-hidden="true" />
                    <span className="lg:hidden">{t("collection.edit")}</span>
                    <span className="hidden lg:inline">{t("collection.edit_my_list")}</span>
                  </Link>
                </Button>
              )}
            </div>
          </div>

          <section
            className="wax-collection-stats hidden md:col-span-2 md:grid md:grid-cols-4 md:border-t md:border-wax-line [&>div]:gap-1 [&>div]:px-2 [&>div]:py-1.5 [&_strong]:text-base lg:[&_strong]:text-lg"
            aria-label={t("collection.summary")}
          >
            <div>
              <span>{t("collection.indexed_cards")}</span>
              <strong>{t("collection.quantity", { value: stats.cards })}</strong>
            </div>
            <div>
              <span>{t("collection.collector_demand")}</span>
              <strong>{t("collection.quantity", { value: stats.wanted })}</strong>
            </div>
            <div>
              <span>{t("collection.known_holds")}</span>
              <strong>{t("collection.quantity", { value: stats.held })}</strong>
            </div>
            <div>
              <span>{t("collection.trade_offers")}</span>
              <strong>{t("collection.quantity", { value: stats.offered })}</strong>
            </div>
          </section>
        </header>

        <section className="wax-collection-index" aria-label={t("collection.card_index")}>
          <div className="sticky top-0 z-40 -mx-1 flex items-center gap-3 bg-background px-1 py-2 md:mt-0 lg:static">
            <label htmlFor="collection-search" className="sr-only">
              {t("collection.search_label")}
            </label>
            <Input
              id="collection-search"
              type="search"
              placeholder={t("collection.search_placeholder")}
              value={table.state.globalFilter}
              onChange={(e) => table.setGlobalFilter(e.target.value)}
              className="min-w-0 flex-1"
            />
            <span
              className="shrink-0 font-mono text-xs text-wax-muted tabular-nums"
              aria-live="polite"
            >
              {!hasCardsError && !isLoadingCards && t("collection.result_count", { count: table.getRowModel().rows.length })}
            </span>
          </div>
          {(isLoadingCards || table.getRowModel().rows.length > 0) && (
            <DataTable.Root
              dir={direction}
              className="lg:h-[60vh]"
              scrollLabel={t("collection.scroll_label")}
              viewportClassName="overscroll-auto lg:overscroll-contain"
            >
              {isLoadingCards && (
                <div
                  className="grid min-h-64 gap-3 p-4"
                  role="status"
                  aria-label={t("collection.loading_cards")}
                >
                  <span className="sr-only">{t("collection.loading_cards")}</span>
                  <Skeleton className="h-12" aria-hidden="true" />
                  <Skeleton className="h-12" aria-hidden="true" />
                  <Skeleton className="h-12" aria-hidden="true" />
                  <Skeleton className="h-12" aria-hidden="true" />
                </div>
              )}
              {!isLoadingCards && (
                <DataTable.Table
                  className="md:min-w-176"
                  aria-busy={isRefreshingCards}
                  aria-rowcount={table.getRowModel().rows.length + 1}
                >
                  <DataTable.Header sticky>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <DataTable.Row key={headerGroup.id} aria-rowindex={1}>
                        {headerGroup.headers.map((header) => {
                          const canSort = header.column.getCanSort();
                          const sortDirection = header.column.getIsSorted();

                          return (
                            <DataTable.Head
                              key={header.id}
                              className={`align-baseline ${header.column.id === "number" ? "w-20" : ""} ${centeredColumns.has(header.column.id) ? "hidden md:table-cell" : ""}`}
                              align={
                                centeredColumns.has(header.column.id)
                                  ? "center"
                                  : "start"
                              }
                              aria-sort={
                                !canSort || !sortDirection
                                  ? canSort
                                    ? "none"
                                    : undefined
                                  : sortDirection === "asc"
                                    ? "ascending"
                                    : "descending"
                              }
                            >
                              {canSort ? (
                                <button
                                  type="button"
                                  onClick={header.column.getToggleSortingHandler()}
                                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-sm text-start [text-transform:inherit] outline-none focus-visible:ring-3 focus-visible:ring-wax-gold ${sortDirection ? "text-wax-ink" : ""}`}
                                >
                                  <table.FlexRender header={header} />
                                  {sortDirection === "asc" ? (
                                    <ArrowUp
                                      className="size-4"
                                      aria-hidden="true"
                                    />
                                  ) : sortDirection === "desc" ? (
                                    <ArrowDown
                                      className="size-4"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <ArrowUpDown
                                      className="size-4 opacity-40"
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                              ) : (
                                <span className="flex min-h-11 items-center">
                                  <table.FlexRender header={header} />
                                </span>
                              )}
                            </DataTable.Head>
                          );
                        })}
                      </DataTable.Row>
                    ))}
                  </DataTable.Header>

                  <CardRows table={table} data={cardsData} language={language} />
                </DataTable.Table>
              )}
            </DataTable.Root>
          )}

          {hasCardsError && (
            <EmptyStatePanel
              className="wax-collection-empty"
              title={<span role="alert">{t("collection.cards_error")}</span>}
              action={
                <Button
                  type="button"
                  variant="outline"
                  disabled={isRefreshingCards}
                  onClick={() => void retryCards()}
                >
                  {t("collection.retry")}
                </Button>
              }
            />
          )}

          {!hasCardsError && !isLoadingCards && table.getRowModel().rows.length === 0 && (
            <EmptyStatePanel
              className="wax-collection-empty"
              title={t(query ? "collection.no_match" : "collection.no_cards")}
              description={
                query
                  ? t("collection.no_search_match", { query: `\u2068${query}\u2069` })
                  : undefined
              }
              action={
                query ? (
                  <TextLink asChild>
                    <button type="button" onClick={resetFilters}>
                      {t("collection.show_all_cards")}
                    </button>
                  </TextLink>
                ) : undefined
              }
            />
          )}
        </section>
      </div>
    </Layout>
  );
}

const ROW_BATCH = 100;

type CardRowsProps = {
  table: ReturnType<typeof useCollectionTable>;
  // Identity props: the body re-renders only when the server rows or language change, not per keystroke.
  data: unknown;
  language: string;
};

// shortcut: rows mount in batches as the sentinel nears view, so find-in-page misses unmounted rows; switch to a virtualizer if checklists pass ~5k cards.
const CardRows = memo(function CardRows({ table, data }: CardRowsProps) {
  const rows = table.getRowModel().rows;
  const [limit, setLimit] = useState(ROW_BATCH);
  const [shownData, setShownData] = useState(data);
  const sentinel = useRef<HTMLTableRowElement>(null);
  if (shownData !== data) {
    setShownData(data);
    setLimit(ROW_BATCH);
  }
  const hasMore = limit < rows.length;

  useEffect(() => {
    const node = sentinel.current;
    if (!hasMore || !node) return;
    // Desktop scrolls inside the table viewport; mobile scrolls the page.
    const viewport = node.closest<HTMLElement>("[data-radix-scroll-area-viewport]");
    const root = viewport && viewport.scrollHeight > viewport.clientHeight ? viewport : null;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setLimit((n) => n + ROW_BATCH),
      { root, rootMargin: "800px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, limit]);

  return (
    <DataTable.Body>
      {rows.slice(0, limit).map((row, index) => (
        <DataTable.Row key={row.id} aria-rowindex={index + 2}>
          {row.getVisibleCells().map((cell) => (
            <DataTable.Cell
              key={cell.id}
              align={centeredColumns.has(cell.column.id) ? "center" : "start"}
              className={centeredColumns.has(cell.column.id) ? "hidden md:table-cell" : undefined}
            >
              <table.FlexRender cell={cell} />
            </DataTable.Cell>
          ))}
        </DataTable.Row>
      ))}
      {hasMore && (
        <tr ref={sentinel} aria-hidden="true">
          <td colSpan={table.getVisibleLeafColumns().length} className="h-px p-0" />
        </tr>
      )}
    </DataTable.Body>
  );
}, (prev, next) => prev.data === next.data && prev.language === next.language);
