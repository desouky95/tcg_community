import type { HttpTypes } from "@medusajs/framework/types";
import {
  Button, Checkbox, createDataTableColumnHelper, DataTable, type DataTablePaginationState, FocusModal, Text, useDataTable,
} from "@medusajs/ui";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../../lib/client";
import type { Form, SetForm } from "../form";
import { Picker } from "./picker";

type Recipient = { id: string; email: string; first_name: string | null; last_name: string | null; has_account: boolean };
type Props = { form: Form; set: SetForm; onClose: () => void };

// Medusa UI does not export this type.
type SelectColumn<T> = NonNullable<Parameters<ReturnType<typeof createDataTableColumnHelper<T>>["select"]>[0]>;

/** Medusa's own select column leaves its checkboxes without accessible names. */
const namedSelect = <T,>(name: (row: T) => string): SelectColumn<T> => ({
  header: ({ table }) => (
    <Checkbox
      aria-label="Select everything on this page"
      checked={table.getIsSomePageRowsSelected() ? "indeterminate" : table.getIsAllPageRowsSelected()}
      onCheckedChange={(checked) => table.toggleAllPageRowsSelected(Boolean(checked))}
    />
  ),
  cell: ({ row }) => (
    <Checkbox aria-label={`Select ${name(row.original)}`} checked={row.getIsSelected()} onCheckedChange={(checked) => row.toggleSelected(Boolean(checked))} />
  ),
});

const recipient = createDataTableColumnHelper<Recipient>();
const customerColumns = [
  recipient.accessor("email", { header: "Email" }),
  recipient.display({
    id: "name", header: "Name", cell: ({ row }) => [row.original.first_name, row.original.last_name].filter(Boolean).join(" ") || "—",
  }),
  recipient.accessor("has_account", { header: "Type", cell: ({ getValue }) => (getValue() ? "Account" : "Guest") }),
];
const recipientColumns = [recipient.select(namedSelect(({ email }) => email)), ...customerColumns];
const product = createDataTableColumnHelper<HttpTypes.AdminProduct>();
const productColumns = [product.select(namedSelect(({ title }) => title)), product.accessor("title", { header: "Product" })];

const CustomerPicker = ({ form, set, onClose }: Props) => (
  <Picker<Recipient>
    title="Choose customers" queryKey="broadcast-recipients" columns={recipientColumns} selected={form.customerIds} max={1000} allowAll
    empty="No customer can get marketing email. Customers who unsubscribed are not listed."
    load={async (query) => {
      const { customers, count } = await sdk.client.fetch<{ customers: Recipient[]; count: number }>("/admin/broadcast-recipients", { query });
      return { rows: customers, count };
    }}
    onSave={(customerIds) => set({ customerIds })} onClose={onClose}
  />
);

const ProductPicker = ({ form, set, onClose }: Props) => (
  <Picker<HttpTypes.AdminProduct>
    title="Choose products" queryKey="broadcast-products" columns={productColumns} selected={form.productIds} max={12}
    empty="Publish a product first."
    load={async (query) => {
      const { products, count } = await sdk.admin.product.list({ ...query, status: ["published"], fields: "id,title" });
      return { rows: products, count };
    }}
    onSave={(productIds) => set({ productIds })} onClose={onClose}
  />
);

const PAGE_SIZE = 20;
const emptyPage: Recipient[] = [];

/** Who a broadcast that can no longer change was written for. */
export function ChosenCustomers({ form: { customerIds }, onClose }: Props) {
  const [pagination, setPagination] = useState<DataTablePaginationState>({ pageIndex: 0, pageSize: PAGE_SIZE });
  // One page of ids at a time: 1,000 ids do not fit in a URL.
  const ids = customerIds.slice(pagination.pageIndex * PAGE_SIZE, (pagination.pageIndex + 1) * PAGE_SIZE);
  const { data = emptyPage, error, isLoading } = useQuery({
    queryKey: ["broadcast-chosen-customers", ids],
    placeholderData: keepPreviousData,
    queryFn: async () => (await sdk.admin.customer.list({ id: ids, limit: PAGE_SIZE, fields: "id,email,first_name,last_name,has_account" })).customers as Recipient[],
  });
  const table = useDataTable({
    data, columns: customerColumns, getRowId: (row) => row.id, rowCount: customerIds.length, isLoading,
    pagination: { state: pagination, onPaginationChange: setPagination },
  });
  return (
    <FocusModal open onOpenChange={onClose}>
      <FocusModal.Content>
        <FocusModal.Header><FocusModal.Title>Chosen customers</FocusModal.Title></FocusModal.Header>
        <FocusModal.Body className="overflow-auto">
          <Text size="small" className="px-6 py-4 text-ui-fg-subtle">Anyone who had unsubscribed was skipped when it was sent. Deleted customers are not listed.</Text>
          {error
            ? <Text size="small" role="alert" className="px-6 py-4 text-ui-fg-error">{error.message}</Text>
            : <DataTable instance={table}><DataTable.Table /><DataTable.Pagination /></DataTable>}
        </FocusModal.Body>
        <FocusModal.Footer><Button size="small" variant="secondary" onClick={onClose}>Close</Button></FocusModal.Footer>
      </FocusModal.Content>
    </FocusModal>
  );
}

export const pickers = { customers: CustomerPicker, products: ProductPicker };
