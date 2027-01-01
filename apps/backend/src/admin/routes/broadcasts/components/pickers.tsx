import type { HttpTypes } from "@medusajs/framework/types";
import { createDataTableColumnHelper } from "@medusajs/ui";
import { sdk } from "../../../lib/client";
import type { Form, SetForm } from "../form";
import { Picker } from "./picker";

type Recipient = { id: string; email: string; first_name: string | null; last_name: string | null; has_account: boolean };
type Props = { form: Form; set: SetForm; onClose: () => void };

const recipient = createDataTableColumnHelper<Recipient>();
const recipientColumns = [
  recipient.select(),
  recipient.accessor("email", { header: "Email" }),
  recipient.display({
    id: "name", header: "Name", cell: ({ row }) => [row.original.first_name, row.original.last_name].filter(Boolean).join(" ") || "—",
  }),
  recipient.accessor("has_account", { header: "Type", cell: ({ getValue }) => (getValue() ? "Account" : "Guest") }),
];
const product = createDataTableColumnHelper<HttpTypes.AdminProduct>();
const productColumns = [product.select(), product.accessor("title", { header: "Product" })];

const CustomerPicker = ({ form, set, onClose }: Props) => (
  <Picker<Recipient>
    title="Choose customers" queryKey="broadcast-recipients" columns={recipientColumns} selected={form.customerIds} max={1000} allowAll
    empty="No customer has opted in to marketing email yet. Customers opt in from their account preferences."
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

export const pickers = { customers: CustomerPicker, products: ProductPicker };
