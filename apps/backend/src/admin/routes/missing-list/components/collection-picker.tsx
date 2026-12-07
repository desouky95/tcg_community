import {
  Button,
  createDataTableColumnHelper,
  DataTable,
  type DataTablePaginationState,
  FocusModal,
  Heading,
  Text,
  useDataTable,
} from "@medusajs/ui";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../../lib/client";

export type Collection = { id: string; name: string; year?: number | null };

// Matches the page size the card-catalog collections route returns.
const PAGE_SIZE = 50;
const helper = createDataTableColumnHelper<Collection>();
const columns = [
  helper.accessor("name", { header: "Collection" }),
  helper.accessor("year", {
    header: "Year",
    cell: ({ getValue }) => <span className="tabular-nums">{getValue() ?? "—"}</span>,
  }),
];

export function CollectionPicker({ onSelect, disabled }: { onSelect: (collection: Collection) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<DataTablePaginationState>({ pageIndex: 0, pageSize: PAGE_SIZE });
  const collections = useQuery({
    queryKey: ["missing-list-catalog", search, pagination.pageIndex],
    enabled: open,
    placeholderData: keepPreviousData,
    queryFn: () =>
      sdk.client.fetch<{ collections: Collection[]; total: number }>(
        `/admin/card-catalog/collections?${new URLSearchParams({ search, page: String(pagination.pageIndex + 1) })}`,
      ),
  });
  const table = useDataTable({
    data: collections.data?.collections ?? [],
    columns,
    getRowId: (c) => c.id,
    rowCount: collections.data?.total ?? 0,
    isLoading: collections.isLoading,
    search: {
      state: search,
      debounce: 300,
      onSearchChange: (value) => {
        setSearch(value);
        setPagination((p) => ({ ...p, pageIndex: 0 }));
      },
    },
    pagination: { state: pagination, onPaginationChange: setPagination },
    // Medusa UI passes the table row here despite its `TData` type.
    onRowClick: (_, row) => {
      setOpen(false);
      onSelect((row as unknown as { original: Collection }).original);
    },
  });

  return (
    <FocusModal open={open} onOpenChange={setOpen}>
      <FocusModal.Trigger asChild>
        <Button size="small" variant="secondary" disabled={disabled}>
          Choose collection
        </Button>
      </FocusModal.Trigger>
      <FocusModal.Content>
        <FocusModal.Header>
          <FocusModal.Title asChild>
            <Heading>Choose a collection</Heading>
          </FocusModal.Title>
        </FocusModal.Header>
        <FocusModal.Body className="flex flex-col items-center overflow-y-auto px-6 py-8">
          <div className="flex w-full max-w-3xl flex-col gap-y-3">
            <FocusModal.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                Select a row to load every card in that collection.
              </Text>
            </FocusModal.Description>
            {collections.error ? (
              <Text size="small" role="alert" className="text-ui-fg-error">
                {collections.error.message}
              </Text>
            ) : (
              <DataTable instance={table}>
                <DataTable.Toolbar className="px-0">
                  <DataTable.Search placeholder="Search collections" autoFocus />
                </DataTable.Toolbar>
                <DataTable.Table />
                <DataTable.Pagination />
              </DataTable>
            )}
          </div>
        </FocusModal.Body>
      </FocusModal.Content>
    </FocusModal>
  );
}
