import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { updateInventoryItemsWorkflow } from "@medusajs/medusa/core-flows";

type Item = { id: string; title?: string | null; metadata?: Record<string, unknown> | null; variants?: unknown[] | null };
type Product = {
  title?: string | null;
  categories?: { name?: string | null }[] | null;
  variants?: { title?: string | null; inventory_items?: { inventory?: Item | null }[] | null }[] | null;
};

type Variant = NonNullable<Product["variants"]>[number];

// Shared kit components belong to several variants, so no single name fits them; only rename
// Medusa's default (variant title) or names this sync wrote, keeping hand-made titles.
function renamed(item: Item | null | undefined, variant: Variant, title: string) {
  if (!item || (item.variants?.length ?? 0) > 1) return [];
  if (!item.metadata?.auto_title && item.title !== variant.title) return [];
  return title === item.title ? [] : [{ id: item.id, title, metadata: { ...item.metadata, auto_title: true } }];
}

/** Inventory pickers only show the item title, so name items "Product › Variant · Category". */
function inventoryTitleUpdates(product: Product) {
  const categories = (product.categories ?? []).map((c) => c?.name).filter(Boolean).join(", ");
  return (product.variants ?? []).flatMap((variant) => {
    const title = `${product.title} › ${variant.title}${categories ? ` · ${categories}` : ""}`;
    return (variant.inventory_items ?? []).flatMap((link) => renamed(link.inventory, variant, title));
  });
}

export async function syncInventoryTitles(container: MedusaContainer, productIds: string[]) {
  if (!productIds.length) return 0;
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product",
    fields: [
      "title",
      "categories.name",
      "variants.title",
      "variants.inventory_items.inventory.id",
      "variants.inventory_items.inventory.title",
      "variants.inventory_items.inventory.metadata",
      "variants.inventory_items.inventory.variants.id",
    ],
    filters: { id: productIds },
  });
  const updates = data.flatMap((product) => inventoryTitleUpdates(product as Product));
  if (updates.length) await updateInventoryItemsWorkflow(container).run({ input: { updates } });
  return updates.length;
}
