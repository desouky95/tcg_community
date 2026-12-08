import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpToLine,
  ChevronRight,
  Edit3,
  FileSpreadsheet,
  Share2,
} from "lucide-react";
import { useMediaQuery } from "@reactuses/core";

import {
  Button,
  DataTable,
  EmptyStatePanel,
  IconButton,
  Input,
  PublicShell,
  Skeleton,
  TextLink,
  ToggleGroup,
  ViewToggle,
  buttonStyles,
} from "@tcg/ui-web";
import Layout from "../../components/Layout";

import { SHOW_OPTIONS, useCollectionPage, type Show } from "./collection.hook";
import { centeredColumns, type useCollectionTable } from "./collection.table";
import { useMotionValueEvent, useScroll } from "motion/react";
import useStore from "../../store/useStore";
import { TrackerGrid } from "./collection.tracker";
import { ShareCollectionMenu } from "../../components/collections/ShareCollectionMenu";
import { useOnboardingTour } from "../../components/onboarding/useOnboardingTour";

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
    isCollector,
    isTracking,
    startTracking,
    tracker,
    progress,
    show,
    setShow,
  } = useCollectionPage();
  const [setStickyMarker, headerStuck] = useStuckBelow(TOOLBAR_HEIGHT);
  const isDesktop = useMediaQuery("(min-width: 48rem)");
  const [view, setView] = useState<CardView>();
  // Phones always open on the quick-tap grid; desktop reopens the last chosen view, else the table.
  const activeView = isTracking ? (view ?? (isDesktop ? (storedView() ?? "list") : "grid")) : "list";
  const chooseView = (value: CardView) => {
    setView(value);
    localStorage.setItem(VIEW_KEY, value);
  };
  const rows = table.getRowModel().rows;
  // Stable while the rows are, so the grid keeps its snapshot between renders.
  const gridCards = useMemo(() => rows.map((row) => row.original).filter((card) => !card.variant), [rows]);
  const { scrollY } = useScroll();
  const setHideHeader = useStore((s) => s.setHideHeader);

  const [showBackToTop, setShowBackToTop] = useState(false);

  useMotionValueEvent(scrollY, "change", (current) => {
    const previous = scrollY.getPrevious() ?? 0;
    setHideHeader(current > previous && current > 150);
    // Roughly two screens down: far enough that scrolling back up is a chore.
    setShowBackToTop(current > window.innerHeight * 2);
  });

  useOnboardingTour("collectionStart", isCollector && Boolean(progress) && !isTracking);
  useOnboardingTour("collectionTracker", isTracking && !isLoadingCards && !hasCardsError);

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
              <Link to="/" className={buttonStyles()}>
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
              <Link to="/" className="focus-ring">
                {t("collection.catalogues")}
              </Link>
            </li>
            {breadcrumb.map(({ name, slug }) => (
              <li key={slug}>
                <ChevronRight aria-hidden="true" />
                <Link to={`/?category=${encodeURIComponent(slug)}`} className="focus-ring">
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

            <CollectionActions
              id={id}
              canEdit={Boolean(currentUser)}
              editSecondary={isCollector && !isTracking}
              shareUserId={isTracking ? currentUser?.id : undefined}
              shareTitle={collection.name}
              onDownload={handleDownloadExcel}
              downloadLabel={isTracking ? t("collection.download_collection") : t("collection.download_checklist")}
            />
          </div>

          {isCollector && (
            <ProgressBlock
              isLoading={!progress}
              isTracking={isTracking}
              progress={progress}
              startTracking={startTracking}
            />
          )}

          <CommunityStats stats={stats} />
        </header>

        <section className="wax-collection-index" aria-label={t("collection.card_index")}>
          <CardIndexToolbar
            table={table}
            show={show}
            setShow={setShow}
            counts={isTracking ? showCounts(progress) : undefined}
            showCount={!hasCardsError && !isLoadingCards}
            view={isTracking ? activeView : undefined}
            setView={chooseView}
          />
          <div ref={setStickyMarker} aria-hidden="true" />
          {activeView === "grid" && !isLoadingCards && rows.length > 0 && (
            <TrackerGrid cards={gridCards} tracker={tracker} resetKey={`${show}|${query}`} kind={collection.type} />
          )}
          {(isLoadingCards || (activeView === "list" && rows.length > 0)) && (
            <DataTable.Root
              dir={direction}
              // From lg the table fits without sideways scrolling, so the page is the only scroll area and the header sticks under the toolbar.
              className="lg:overflow-visible"
              scrollLabel={t("collection.scroll_label")}
              viewportClassName="overscroll-auto lg:overflow-visible!"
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
                  <CardTableHeader table={table} stuck={headerStuck} />

                  <CardRows
                    table={table}
                    data={cardsData}
                    language={language}
                    columns={table.getVisibleLeafColumns().map((column) => column.id).join()}
                  />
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

          {!hasCardsError && !isLoadingCards && rows.length === 0 && (
            <CardIndexEmpty query={query} show={show} id={id} resetFilters={resetFilters} />
          )}
        </section>
      </div>
      {showBackToTop && (
        <IconButton
          type="button"
          variant="outline"
          aria-label={t("collection.back_to_top")}
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            })
          }
          className="fixed end-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 size-12 rounded-full bg-wax-card shadow-lifted xl:end-8 xl:bottom-8 motion-safe:animate-in"
        >
          <ArrowUpToLine aria-hidden="true" className="size-5" />
        </IconButton>
      )}
    </Layout>
  );
}

type CollectionTable = ReturnType<typeof useCollectionTable>;
type Progress = ReturnType<typeof useCollectionPage>["progress"];

const showCounts = (progress: Progress): Record<Show, number> | undefined =>
  progress && {
    all: progress.total,
    owned: progress.owned,
    missing: progress.total - progress.owned,
    spares: progress.spares,
  };

type CollectionActionsProps = {
  id?: string;
  canEdit: boolean;
  editSecondary: boolean;
  onDownload: () => void;
  downloadLabel: string;
  /** Set only while the signed-in collector tracks this checklist. */
  shareUserId?: string | number;
  shareTitle: string;
};

const COLUMNS = ["grid-cols-1", "grid-cols-2", "grid-cols-3"];

function CollectionActions({ id, canEdit, editSecondary, onDownload, downloadLabel, shareUserId, shareTitle }: CollectionActionsProps) {
  const { t } = useTranslation();
  const canShare = Boolean(id && shareUserId);
  return (
    <div data-tour="collection-actions" className={`wax-collection-actions grid min-w-0 flex-1 gap-2 md:flex-none ${COLUMNS[Number(canEdit) + Number(canShare)]}`}>
      <Button
        className="w-full whitespace-nowrap md:w-auto"
        size="sm"
        variant="outline"
        tone="success"
        type="button"
        onClick={onDownload}
        aria-label={downloadLabel}
      >
        <FileSpreadsheet aria-hidden="true" />
        <span className="lg:hidden">{t("collection.download")}</span>
        <span className="hidden lg:inline">{downloadLabel}</span>
      </Button>
      {canEdit && (
        <Button asChild className="w-full whitespace-nowrap md:w-auto" size="sm" variant={editSecondary ? "outline" : undefined}>
          <Link to={`/collection/${id}/edit`} aria-label={t("collection.edit_my_list")}>
            <Edit3 aria-hidden="true" />
            <span className="lg:hidden">{t("collection.edit")}</span>
            <span className="hidden lg:inline">{t("collection.edit_my_list")}</span>
          </Link>
        </Button>
      )}
      {canShare && (
        <ShareCollectionMenu userId={shareUserId!} checklistId={id!} title={shareTitle} className="w-full md:w-auto">
          <Share2 aria-hidden="true" />
          <span className="lg:hidden">{t("collection.share")}</span>
          <span className="hidden lg:inline">{t("collection.share_collection")}</span>
        </ShareCollectionMenu>
      )}
    </div>
  );
}

function CommunityStats({ stats }: { stats: ReturnType<typeof useCollectionPage>["stats"] }) {
  const { t } = useTranslation();
  const items = [
    ["collection.cards_total", stats.cards],
    ["collection.columns.wanted", stats.wanted],
    ["collection.columns.held", stats.held],
    ["collection.columns.offered", stats.offered],
  ] as const;
  return (
    <section
      data-tour="community-stats"
      className="wax-collection-stats hidden md:col-span-2 md:grid md:grid-cols-4 md:border-t md:border-wax-line [&>div]:gap-1 [&>div]:px-2 [&>div]:py-1.5 [&_strong]:text-base lg:[&_strong]:text-lg"
      aria-label={t("collection.community")}
    >
      {items.map(([label, value]) => (
        <div key={label}>
          <span>{t(label)}</span>
          <strong>{t("collection.quantity", { value })}</strong>
        </div>
      ))}
    </section>
  );
}

type CardIndexToolbarProps = {
  table: CollectionTable;
  show: Show;
  setShow: (value: Show) => void;
  counts?: Record<Show, number>;
  showCount: boolean;
  view?: "grid" | "list";
  setView: (value: "grid" | "list") => void;
};

function CardIndexToolbar({ table, show, setShow, counts, showCount, view, setView }: CardIndexToolbarProps) {
  const { t } = useTranslation();
  return (
    <div className="sticky top-0 z-40 -mx-1 flex flex-wrap items-center gap-x-3 gap-y-2 bg-background px-1 py-2 md:mt-0">
      <label htmlFor="collection-search" className="sr-only">
        {t("collection.search_label")}
      </label>
      <Input
        id="collection-search"
        data-tour="card-search"
        type="search"
        placeholder={t("collection.search_placeholder")}
        value={table.state.globalFilter}
        onChange={(e) => table.setGlobalFilter(e.target.value)}
        className="min-w-0 flex-1 basis-40 md:basis-56"
      />
      {view && (
        <div data-tour="card-view" className="shrink-0">
          <ViewToggle
            value={view}
            onChange={setView}
            labels={{ grid: t("collection.tracker.grid_view"), list: t("collection.tracker.table_view") }}
            groupLabel={t("collection.tracker.view_label")}
          />
        </div>
      )}
      {counts && <ShowFilter show={show} setShow={setShow} counts={counts} />}
      <span className="shrink-0 font-mono text-xs text-wax-muted tabular-nums" aria-live="polite">
        {showCount && t("collection.result_count", { count: table.getRowModel().rows.length })}
        {showCount && show !== "all" && <span className="sr-only"> · {t(`collection.show.${show}`)}</span>}
      </span>
    </div>
  );
}

type CardView = "grid" | "list";
const VIEW_KEY = "collection-card-view";
const storedView = (): CardView | undefined => {
  const value = localStorage.getItem(VIEW_KEY);
  return value === "grid" || value === "list" ? value : undefined;
};

// Height of the sticky search toolbar (py-2 around the 50px input); the table header pins right below it.
const TOOLBAR_HEIGHT = 66;

/** True once the marker scrolls above `offset` px from the top, i.e. the table header is pinned. */
function useStuckBelow(offset: number) {
  const [marker, setMarker] = useState<HTMLDivElement | null>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!marker) return;
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(entry.boundingClientRect.top < offset),
      { rootMargin: `-${offset}px 0px 0px 0px` },
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, [marker, offset]);
  return [setMarker, stuck] as const;
}

function ShowFilter({ show, setShow, counts }: { show: Show; setShow: (value: Show) => void; counts: Record<Show, number> }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup.Root
      type="single"
      value={show}
      onValueChange={(value) => value && setShow(value as Show)}
      aria-label={t("collection.show_label")}
      data-tour="card-show"
      className="order-last grid w-full grid-cols-4 gap-1 rounded-md bg-wax-input p-1 md:order-none md:flex md:w-auto"
    >
      {SHOW_OPTIONS.map((option) => (
        <ToggleGroup.Item key={option} value={option} className="min-h-11 min-w-0 flex-col gap-0 px-1 whitespace-nowrap md:min-h-10 md:flex-row md:gap-1.5 md:px-3">
          {t(`collection.show.${option}`)}{" "}
          <span className="font-mono text-xs font-semibold tabular-nums opacity-70">
            {t("collection.quantity", { value: counts[option] })}
          </span>
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

function SortIcon({ direction }: { direction: false | "asc" | "desc" }) {
  if (direction === "asc") return <ArrowUp className="size-4" aria-hidden="true" />;
  if (direction === "desc") return <ArrowDown className="size-4" aria-hidden="true" />;
  return <ArrowUpDown className="size-4 opacity-40" aria-hidden="true" />;
}

function CardTableHeader({ table, stuck }: { table: CollectionTable; stuck: boolean }) {
  return (
    <DataTable.Header
      sticky
      // Square corners while pinned under the toolbar; rounded to match the table border otherwise.
      className={`lg:[&_th]:top-[4.125rem] ${stuck ? "" : "lg:[&_th:first-child]:rounded-ss-lg lg:[&_th:last-child]:rounded-se-lg"}`}
    >
      {table.getHeaderGroups().map((headerGroup) => (
        <DataTable.Row key={headerGroup.id} aria-rowindex={1}>
          {headerGroup.headers.map((header) => {
            const canSort = header.column.getCanSort();
            const sortDirection = header.column.getIsSorted();
            const centered = centeredColumns.has(header.column.id);
            return (
              <DataTable.Head
                key={header.id}
                className={`align-baseline ${header.column.id === "number" ? "w-14 md:w-20" : ""} ${centered ? "hidden md:table-cell" : ""}`}
                align={centered ? "center" : "start"}
                aria-sort={canSort ? (sortDirection ? ARIA_SORT[sortDirection] : "none") : undefined}
              >
                {canSort ? (
                  <button
                    type="button"
                    onClick={header.column.getToggleSortingHandler()}
                    className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-sm text-start [text-transform:inherit] outline-none focus-visible:ring-3 focus-visible:ring-wax-gold ${sortDirection ? "text-wax-ink" : ""}`}
                  >
                    <table.FlexRender header={header} />
                    <SortIcon direction={sortDirection} />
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
  );
}

type CardIndexEmptyProps = { query: string; show: Show; id?: string; resetFilters: () => void };

function CardIndexEmpty({ query, show, id, resetFilters }: CardIndexEmptyProps) {
  const { t } = useTranslation();
  if (query) {
    return (
      <EmptyStatePanel
        className="wax-collection-empty"
        title={t("collection.no_match")}
        description={t("collection.no_search_match", { query: `\u2068${query}\u2069` })}
        action={
          <TextLink asChild>
            <button type="button" onClick={resetFilters}>
              {t("collection.show_all_cards")}
            </button>
          </TextLink>
        }
      />
    );
  }
  return (
    <EmptyStatePanel
      className="wax-collection-empty"
      title={t(show === "all" ? "collection.no_cards" : `collection.empty_${show}`)}
      action={
        show === "owned" ? (
          <TextLink asChild>
            <Link to={`/collection/${id}/edit`}>{t("collection.edit_my_list")}</Link>
          </TextLink>
        ) : undefined
      }
    />
  );
}

type ProgressBlockProps = {
  isLoading: boolean;
  isTracking: boolean;
  progress?: { total: number; owned: number; spareCopies: number };
  startTracking: ReturnType<typeof useCollectionPage>["startTracking"];
};

function ProgressBlock({ isLoading, isTracking, progress, startTracking }: ProgressBlockProps) {
  const { t } = useTranslation();
  if (isLoading || !progress) {
    return <Skeleton className="h-16 md:col-span-2" aria-hidden="true" />;
  }

  if (!isTracking) {
    return (
      <section
        data-tour="start-tracking"
        aria-labelledby="collection-start-title"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-wax-line bg-wax-card px-4 py-3 md:col-span-2"
      >
        <div className="min-w-0">
          <h2 id="collection-start-title" className="font-display text-base font-bold text-wax-ink">
            {t("collection.start_title")}
          </h2>
          <p className="text-sm text-wax-muted">{t("collection.start_description")}</p>
          {startTracking.isError && (
            <p role="alert" className="mt-1 text-sm font-semibold text-danger-600">
              {t("collection.start_error")}
            </p>
          )}
        </div>
        <Button
          type="button"
          size="sm"
          disabled={startTracking.isPending}
          aria-busy={startTracking.isPending}
          onClick={() => startTracking.mutate()}
        >
          {t("collection.start_tracking")}
        </Button>
      </section>
    );
  }

  const { owned, total, spareCopies } = progress;
  const missing = total - owned;
  const complete = total > 0 && missing === 0;
  const pct = total ? (owned / total) * 100 : 0;
  return (
    <section data-tour="collection-progress" aria-labelledby="collection-progress-title" className="grid gap-2 md:col-span-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="collection-progress-title" className="font-display text-xl font-bold tabular-nums text-wax-ink">
          {t("collection.owned_of_total", { owned, total })}
        </h2>
        <p className="text-sm font-semibold tabular-nums text-wax-muted">
          {complete
            ? t("collection.complete")
            : `${t("collection.missing_count", { count: missing })} · ${t("collection.spare_count", { count: spareCopies })}`}
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={owned}
        aria-label={t("collection.your_progress")}
        className="h-2 overflow-hidden rounded-full bg-wax-line/60"
      >
        <div
          className={`h-full rounded-full ${complete ? "bg-signature-lime-500" : "bg-primary-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </section>
  );
}

const ROW_BATCH = 100;

type CardRowsProps = {
  table: CollectionTable;
  // Identity props: the body re-renders only when rows, language or visible columns change, not per keystroke.
  data: unknown;
  language: string;
  columns: string;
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
    <DataTable.Body data-tour="card-rows">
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
}, (prev, next) =>
  prev.data === next.data && prev.language === next.language && prev.columns === next.columns);
