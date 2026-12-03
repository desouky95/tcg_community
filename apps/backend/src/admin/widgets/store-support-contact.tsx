import { defineWidgetConfig } from "@medusajs/admin-sdk";
import type { AdminStore, DetailWidgetProps } from "@medusajs/framework/types";
import { PencilSquare, Spinner } from "@medusajs/icons";
import { Button, Container, Drawer, Input, Label, Text, toast } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../lib/client";

const fields = [
  { key: "support_phone", label: "Phone", type: "tel", valid: /^\+?[\d\s()-]{6,20}$/ },
  { key: "support_email", label: "Email", type: "email", valid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  ...(["Facebook", "Instagram", "TikTok", "YouTube", "X"] as const).map((label) => ({
    key: `social_${label.toLowerCase()}` as `social_${Lowercase<typeof label>}`,
    label,
    type: "url" as const,
    valid: /^https:\/\/\S+$/,
  })),
];
type Key = (typeof fields)[number]["key"];
const read = (get: (key: Key) => string) =>
  Object.fromEntries(fields.map(({ key }) => [key, get(key)])) as Record<Key, string>;

const StoreSupportContactWidget = ({ data }: DetailWidgetProps<AdminStore>) => {
  const queryKey = ["store-support-contact", data.id];
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => read(() => ""));

  const { data: store, isLoading } = useQuery({
    queryKey,
    queryFn: () => sdk.admin.store.retrieve(data.id).then(({ store }) => store),
  });
  const value = (key: Key) => (typeof store?.metadata?.[key] === "string" ? (store.metadata[key] as string) : "");

  const save = useMutation({
    // An empty string deletes the metadata key, which hides that row on the storefront.
    mutationFn: () => sdk.admin.store.update(data.id, { metadata: { ...store?.metadata, ...read((key) => form[key].trim()) } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success("Footer contact saved");
      setOpen(false);
    },
    onError: (error) => toast.error(error.message || "Could not save footer contact"),
  });

  const invalid = fields.filter(({ key, valid }) => form[key].trim() && !valid.test(form[key].trim()));

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Text size="small" leading="compact" weight="plus">Customer support & social</Text>
          <Text size="small" leading="compact" className="text-ui-fg-subtle">Shown in the storefront footer</Text>
        </div>
        <Button
          size="small"
          variant="secondary"
          aria-label="Edit customer support and social links"
          disabled={isLoading}
          onClick={() => {
            setForm(read(value));
            setOpen(true);
          }}
        >
          <PencilSquare />
        </Button>
      </div>
      {isLoading ? (
        <div className="flex justify-center px-6 py-4"><Spinner className="animate-spin" /></div>
      ) : (
        fields.map(({ key, label }) => (
          <div key={key} className="grid grid-cols-2 items-center px-6 py-4">
            <Text size="small" leading="compact" weight="plus" className="text-ui-fg-subtle">{label}</Text>
            <Text size="small" leading="compact">{value(key) || "-"}</Text>
          </div>
        ))
      )}

      <Drawer open={open} onOpenChange={setOpen}>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Edit customer support & social</Drawer.Title>
          </Drawer.Header>
          <Drawer.Body className="flex flex-col gap-y-4 p-4">
            {fields.map(({ key, label, type }) => (
              <div key={key} className="flex flex-col gap-y-2">
                <Label htmlFor={key}>{label}</Label>
                <Input
                  id={key}
                  type={type}
                  value={form[key]}
                  aria-invalid={invalid.some((field) => field.key === key)}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
                {invalid.some((field) => field.key === key) && (
                  <Text size="small" className="text-ui-fg-error">{type === "url" ? `Enter a full https:// link to ${label}.` : `Enter a valid ${label.toLowerCase()}.`}</Text>
                )}
              </div>
            ))}
            <Text size="small" className="text-ui-fg-subtle">Leave a field empty to hide it from the footer.</Text>
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close asChild>
              <Button size="small" variant="secondary" disabled={save.isPending}>Cancel</Button>
            </Drawer.Close>
            <Button size="small" isLoading={save.isPending} disabled={invalid.length > 0} onClick={() => save.mutate()}>
              Save
            </Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer>
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "store.details",
});

export default StoreSupportContactWidget;
