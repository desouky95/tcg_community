import {
  cellSpanningFeature,
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import type { Card } from "@tcg/api-contracts";
import type { TFunction } from "i18next";
import { Check, Circle } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  cellSpanningFeature,
  columnVisibilityFeature,
  filterFns: {
    includesString: filterFn_includesString,
  },
});
const columnHelper = createColumnHelper<typeof features, Card>();
export const centeredColumns = new Set([
  "needCount",
  "holdCount",
  "offerCount",
]);

const countColumn = (
  key: "needCount" | "holdCount" | "offerCount",
  header: string,
  tone: string,
  t: TFunction,
) =>
  columnHelper.accessor(key, {
    header,
    cell: ({ row }) => (
      <span className={`wax-count ${tone}`}>
        {t("collection.quantity", { value: row.original[key] ?? 0 })}
      </span>
    ),
    enableSorting: true,
  });

const createColumns = (t: TFunction) => columnHelper.columns([
  columnHelper.accessor("number", {
    header: () => (
      <>
        <span aria-hidden="true">#</span>
        <span className="sr-only">{t("collection.columns.number")}</span>
      </>
    ),
    cell: ({ row }) => (
      <span className="wax-card-number font-semibold">
        <bdi>{row.original.number}</bdi>
      </span>
    ),
  }),
  columnHelper.accessor("name", {
    header: t("collection.columns.card"),
    cell: ({ row }) => {
      const detail = [row.original.type, row.original.section]
        .filter(Boolean)
        .join(" · ");
      return (
        <div className="min-w-0">
          <span className="block font-bold text-wax-ink">
            <bdi>{row.original.name}</bdi>
          </span>
          {detail && (
            <span className="block text-xs text-wax-muted">
              <bdi>{detail}</bdi>
            </span>
          )}
          {/* Count columns are hidden below md; show them inline instead. */}
          <span className="mt-1 flex flex-wrap gap-x-3 font-mono text-xs tabular-nums whitespace-nowrap text-wax-muted md:hidden">
            <span>{t("collection.wanted_count", { value: row.original.needCount ?? 0 })}</span>
            <span>{t("collection.held_count", { value: row.original.holdCount ?? 0 })}</span>
            <span>{t("collection.offered_count", { value: row.original.offerCount ?? 0 })}</span>
          </span>
        </div>
      );
    },
    spanRows: true,
    enableSorting: false,
    enableColumnFilter: true,
    enableHiding: true,
  }),
  columnHelper.accessor("userCard", {
    id: "mine",
    header: t("collection.columns.mine"),
    enableSorting: false,
    cell: ({ row }) => {
      const owned = row.original.userCard?.quantity ?? 0;
      const spare = row.original.userCard?.duplicates ?? 0;
      return owned > 0 ? (
        <span className="inline-flex flex-wrap items-center gap-x-1.5 rounded-full bg-signature-lime-500 px-2.5 py-1 text-xs font-bold text-ink-900 md:flex-nowrap md:whitespace-nowrap">
          <Check className="size-3.5" aria-hidden="true" />
          {owned > 1
            ? t("collection.owned_count", { value: owned })
            : t("collection.owned")}
          {spare > 0 && (
            <span className="font-semibold whitespace-nowrap opacity-70">· {t("collection.spare_count", { count: spare })}</span>
          )}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-dashed border-wax-line px-2.5 py-1 text-xs font-semibold text-wax-muted">
          <Circle className="size-3.5" aria-hidden="true" />
          {t("collection.missing")}
        </span>
      );
    },
  }),
  countColumn("needCount", t("collection.columns.wanted"), "wax-count-wanted", t),
  countColumn("holdCount", t("collection.columns.held"), "wax-count-held", t),
  countColumn("offerCount", t("collection.columns.offered"), "wax-count-offered", t),
]);

type UseCollectionTableArgs = {
  data: Card[];
  sorting: SortingState;
  filters: ColumnFiltersState;
  query: string;
  visibleColumns?: ColumnVisibilityState;
  onSortingChange: (updater: Updater<SortingState>) => void;
  onColumnFiltersChange: (updater: Updater<ColumnFiltersState>) => void;
  onGlobalFilterChange?: (updater: Updater<string>) => void;
};
export const useCollectionTable = ({
  data,
  filters,
  sorting,
  onColumnFiltersChange,
  onSortingChange,
  onGlobalFilterChange,
  query,
  visibleColumns,
}: UseCollectionTableArgs) => {
  const { t } = useTranslation();
  const columns = useMemo(() => createColumns(t), [t]);
  const table = useTable({
    key: "cards",
    columns,
    features,
    data,
    manualSorting: true,
    manualFiltering: true,
    enableSorting: true,
    enableColumnFilters: true,
    enableSortingRemoval: true,
    defaultColumn: {
      enableColumnFilter: false,
    },
    state: {
      sorting,
      columnFilters: filters,
      globalFilter: query,
      columnVisibility: visibleColumns,
    },
    onSortingChange,
    onColumnFiltersChange,
    onGlobalFilterChange,
    meta: {
      maxWidth: 10,
    },
    // debugTable: true,
    // debugColumns: true,
    // debugColumnVisibilityFeature: true,
  });
  return table;
};
