import { Button, Checkbox, Input, Select, Text, toast } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";
import { providerLabel } from "./provider-label";

const PAGE_SIZE = 10;

export function ProductBlocklist({ regionId, providers }: { regionId: string; providers: string[] }) {
  const client = useQueryClient();
  const [providerId, setProviderId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const activeProvider = providers.includes(providerId) ? providerId : "";
  const products = useQuery({
    queryKey: ["payment-blocklist-products", search, page],
    enabled: Boolean(activeProvider),
    queryFn: () => sdk.admin.product.list({
      fields: "id,title,metadata",
      q: search.trim() || undefined,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    }),
  });
  const save = useMutation({
    mutationFn: ({ productId, blocked }: { productId: string; blocked: boolean }) =>
      sdk.client.fetch("/admin/payment-settings/blocklist", {
        method: "POST",
        body: { region_id: regionId, provider_id: activeProvider, product_id: productId, blocked },
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["payment-blocklist-products"] }),
    onError: (error) => toast.error(error.message),
  });

  if (!providers.length) return null;
  return (
    <div className="grid gap-2 border-t pt-4">
      <Text weight="plus">Product payment blocks</Text>
      <Text className="text-ui-fg-subtle">
        Pick a payment method, then tick products that must not be paid with it. A cart holding a ticked product hides that method at checkout. Applies in every region; a region’s fallback stays available.
      </Text>
      <Select value={activeProvider} onValueChange={setProviderId} disabled={save.isPending}>
        <Select.Trigger aria-label="Payment provider to block">
          <Select.Value placeholder="Choose a payment provider" />
        </Select.Trigger>
        <Select.Content>
          {providers.map((id) => <Select.Item key={id} value={id}>{providerLabel(id)}</Select.Item>)}
        </Select.Content>
      </Select>
      {activeProvider && (
        <>
          <Input
            type="search"
            aria-label="Search products"
            placeholder="Search products"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
          />
          {products.isPending && <Text role="status">Loading products…</Text>}
          {products.error && <Text role="alert" className="text-ui-fg-error">{products.error.message}</Text>}
          {products.data?.products.length === 0 && <Text>No products found.</Text>}
          {products.data?.products.map((product) => {
            const blocked = product.metadata?.blocked_payment_providers;
            return (
              <label key={product.id} className="flex items-center gap-2">
                <Checkbox
                  checked={Array.isArray(blocked) && blocked.includes(activeProvider)}
                  disabled={save.isPending}
                  onCheckedChange={(checked) => save.mutate({ productId: product.id, blocked: checked === true })}
                />
                <Text>{product.title}</Text>
              </label>
            );
          })}
          {products.data && products.data.count > PAGE_SIZE && (
            <div className="flex gap-2">
              <Button variant="secondary" size="small" disabled={page === 0} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button variant="secondary" size="small" disabled={(page + 1) * PAGE_SIZE >= products.data.count} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
