import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ListCheckbox } from "@medusajs/icons";
import {
  Button,
  Container,
  createDataTableColumnHelper,
  DataTable,
  type DataTablePaginationState,
  Heading,
  StatusBadge,
  Text,
  useDataTable,
} from "@medusajs/ui";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sdk } from "../../lib/client";

type MissingList = {
  id: string;
  title: string;
  status: string;
  created_at: string;
  metadata: { catalog_collection_name?: string | null } | null;
};

const PAGE_SIZE = 20;
const helper = createDataTableColumnHelper<MissingList>();
const columns = [
  helper.accessor("title", { header: "Title" }),
  helper.display({
    id: "source",
    header: "Source",
    cell: ({ row }) => row.original.metadata?.catalog_collection_name ?? "CSV import",
  }),
  helper.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => (
      <StatusBadge color={getValue() === "published" ? "green" : "grey"}>
        {getValue() === "published" ? "Published" : "Draft"}
      </StatusBadge>
    ),
  }),
  helper.accessor("created_at", {
    header: "Created",
    cell: ({ getValue }) => <span className="tabular-nums">{new Date(getValue()).toLocaleDateString()}</span>,
  }),
];

const MissingListsPage = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<DataTablePaginationState>({ pageIndex: 0, pageSize: PAGE_SIZE });
  const lists = useQuery({
    queryKey: ["missing-lists", search, pagination.pageIndex],
    placeholderData: keepPreviousData,
    queryFn: () =>
      sdk.client.fetch<{ products: MissingList[]; count: number }>("/admin/missing-lists", {
        query: { q: search || undefined, limit: PAGE_SIZE, offset: pagination.pageIndex * PAGE_SIZE },
      }),
  });
  const table = useDataTable({
    data: lists.data?.products ?? [],
    columns,
    getRowId: (p) => p.id,
    rowCount: lists.data?.count ?? 0,
    isLoading: lists.isLoading,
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
    onRowClick: (_, row) => navigate(`/missing-list/${(row as unknown as { original: MissingList }).original.id}`),
  });

  return (
    <Container className="divide-y p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <Heading level="h1">Missing lists</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Draft products built from a card collection or a CSV file.
          </Text>
        </div>
        <div className="flex gap-2">
          <Button size="small" variant="secondary" asChild>
            <Link to="/missing-list/import">Import CSV</Link>
          </Button>
          <Button size="small" asChild>
            <Link to="/missing-list/external">Create from collection</Link>
          </Button>
        </div>
      </div>
      {lists.error ? (
        <Text size="small" role="alert" className="px-6 py-4 text-ui-fg-error">
          {lists.error.message}
        </Text>
      ) : (
        <DataTable instance={table}>
          <DataTable.Toolbar>
            <DataTable.Search placeholder="Search by title" />
          </DataTable.Toolbar>
          <DataTable.Table
            emptyState={{
              empty: { heading: "No missing lists yet", description: "Create one from a collection or import a CSV." },
              filtered: { heading: "No matches", description: "Try a different title." },
            }}
          />
          <DataTable.Pagination />
        </DataTable>
      )}
    </Container>
  );
};

export const handle = { breadcrumb: () => "Missing lists" };
export const config = defineRouteConfig({ label: "Missing lists", icon: ListCheckbox });
export default MissingListsPage;
