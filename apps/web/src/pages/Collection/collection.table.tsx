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
import { Check, Circle } from "lucide-react";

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
) =>
  columnHelper.accessor(key, {
    header,
    cell: ({ row }) => (
      <span className={`wax-count ${tone}`}>{row.original[key] ?? 0}</span>
    ),
    enableSorting: true,
  });

const columns = columnHelper.columns([
  columnHelper.accessor("number", {
    header: () => (
      <>
        <span aria-hidden="true">#</span>
        <span className="sr-only">Number</span>
      </>
    ),
    cell: ({ row }) => (
      <span className="wax-card-number font-semibold">
        {row.original.number}
      </span>
    ),
  }),
  columnHelper.accessor("name", {
    header: "Card",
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
          <span className="mt-1 flex gap-3 font-mono text-xs tabular-nums text-wax-muted md:hidden">
            <span>Wanted {row.original.needCount ?? 0}</span>
            <span>Held {row.original.holdCount ?? 0}</span>
            <span>Offered {row.original.offerCount ?? 0}</span>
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
    header: "Mine",
    enableSorting: false,
    cell: ({ row }) => {
      const owned = row.original.userCard?.quantity ?? 0;
      const spare = row.original.userCard?.duplicates ?? 0;
      return owned > 0 ? (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-signature-lime-500 px-2.5 py-1 text-xs font-bold text-[#111]">
          <Check className="size-3.5" aria-hidden="true" />
          Owned{owned > 1 && ` ×${owned}`}
          {spare > 0 && (
            <span className="font-semibold opacity-70">· {spare} spare</span>
          )}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-dashed border-wax-line px-2.5 py-1 text-xs font-semibold text-wax-muted">
          <Circle className="size-3.5" aria-hidden="true" />
          Missing
        </span>
      );
    },
  }),
  countColumn("needCount", "Wanted", "wax-count-wanted"),
  countColumn("holdCount", "Held", "wax-count-held"),
  countColumn("offerCount", "Offered", "wax-count-offered"),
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
