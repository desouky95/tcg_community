import { defineRouteConfig } from "@medusajs/admin-sdk";
import { Envelope } from "@medusajs/icons";
import {
  Button, Container, createDataTableColumnHelper, DataTable, type DataTablePaginationState, Heading, Text, useDataTable,
} from "@medusajs/ui";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sdk } from "../../lib/client";
import { type Broadcast, BroadcastStatus } from "./status";

const PAGE_SIZE = 20;
const helper = createDataTableColumnHelper<Broadcast>();
const columns = [
  helper.accessor("content.subject", {
    header: "Subject",
    // Keyboard users can't click a row. Stopping the click keeps the row from navigating a second time.
    cell: ({ getValue, row }) => (
      <Link to={`/broadcasts/${row.original.id}`} dir="auto" className="rounded outline-none focus-visible:shadow-borders-focus" onClick={(event) => event.stopPropagation()}>
        {getValue()}
      </Link>
    ),
  }),
  helper.accessor("status", { header: "Status", cell: ({ getValue }) => <BroadcastStatus status={getValue()} /> }),
  helper.accessor("recipient_count", {
    header: "Recipients",
    cell: ({ getValue, row }) => <span className="tabular-nums">{getValue() ?? `${row.original.customer_ids.length} selected`}</span>,
  }),
  helper.accessor("sent_at", {
    header: "Sent",
    cell: ({ getValue }) => <span className="tabular-nums">{getValue() ? new Date(getValue()!).toLocaleString() : "—"}</span>,
  }),
];

const loadPage = (pageIndex: number) => sdk.client.fetch<{ broadcasts: Broadcast[]; count: number }>("/admin/broadcasts", {
  query: { limit: PAGE_SIZE, offset: pageIndex * PAGE_SIZE },
});
const emptyPage = { broadcasts: [], count: 0 };

function BroadcastTable() {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState<DataTablePaginationState>({ pageIndex: 0, pageSize: PAGE_SIZE });
  const { data = emptyPage, error, isLoading } = useQuery({
    queryKey: ["broadcasts", pagination.pageIndex],
    placeholderData: keepPreviousData,
    queryFn: () => loadPage(pagination.pageIndex),
  });
  const table = useDataTable({
    data: data.broadcasts,
    columns,
    getRowId: (broadcast) => broadcast.id,
    rowCount: data.count,
    isLoading,
    pagination: { state: pagination, onPaginationChange: setPagination },
    // Medusa UI passes the table row here despite its `TData` type.
    onRowClick: (_, row) => navigate(`/broadcasts/${(row as unknown as { original: Broadcast }).original.id}`),
  });
  if (error) return <Text size="small" role="alert" className="px-6 py-4 text-ui-fg-error">{error.message}</Text>;
  return (
    <DataTable instance={table}>
      <DataTable.Table
        emptyState={{ empty: { heading: "No broadcasts yet", description: "Create one to email your customers." } }}
      />
      <DataTable.Pagination />
    </DataTable>
  );
}

const BroadcastsPage = () => (
  <Container className="divide-y p-0">
    <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
      <div>
        <Heading level="h1">Broadcasts</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Marketing emails to customers who have not unsubscribed.
        </Text>
      </div>
      <Button size="small" asChild>
        <Link to="/broadcasts/new">Create broadcast</Link>
      </Button>
    </div>
    <BroadcastTable />
  </Container>
);

export const handle = { breadcrumb: () => "Broadcasts" };
export const config = defineRouteConfig({ label: "Broadcasts", icon: Envelope });
export default BroadcastsPage;
