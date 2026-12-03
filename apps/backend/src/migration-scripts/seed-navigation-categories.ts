import type { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createProductCategoriesWorkflow, updateProductCategoriesWorkflow } from "@medusajs/medusa/core-flows";

// Category tree the storefront navigation links to (`/categories/<handle>`). Handles must match the navigation exactly.
const TREE = [
  {
    name: "Football Cards",
    handle: "football-cards",
    children: [
      ["Sealed Boxes", "football-cards-sealed-boxes"],
      ["Packs & Multipacks", "football-cards-packs"],
      ["Tins", "football-cards-tins"],
      ["Starter Packs", "football-cards-starter-packs"],
      ["Team & Fan Sets", "football-cards-team-fan-sets"],
      ["Complete Sets", "football-cards-complete-sets"],
      ["Single Cards", "football-cards-singles"],
    ],
  },
  {
    name: "Football Stickers",
    handle: "football-stickers",
    children: [
      ["Sticker Boxes", "sticker-boxes"],
      ["Sticker Packs", "sticker-packs"],
      ["Albums", "sticker-albums"],
      ["Bundles", "sticker-bundles"],
      ["Complete Sets", "stickers-complete-sets"],
      ["Single Stickers", "sticker-singles"],
    ],
  },
  {
    name: "Entertainment",
    handle: "entertainment",
    children: [
      ["Trading Cards", "entertainment-trading-cards"],
      ["Sticker Packs", "entertainment-sticker-packs"],
      ["Sticker Albums", "entertainment-sticker-albums"],
      ["Singles", "entertainment-singles"],
    ],
  },
  {
    name: "Missing Lists",
    handle: "missing-lists",
    children: [
      ["Football Cards", "missing-lists-football-cards"],
      ["Football Stickers", "missing-lists-football-stickers"],
      ["Entertainment", "missing-lists-entertainment"],
    ],
  },
] as const;

export default async function seedNavigationCategories({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const handles = TREE.flatMap(({ handle, children }) => [handle, ...children.map(([, child]) => child)]);
  const { data } = await query.graph({ entity: "product_category", fields: ["id", "handle", "parent_category_id"], filters: { handle: handles } });
  const ids = new Map(data.map((row) => [row.handle, row.id]));

  // Existing handles keep their name and rank, so admin edits survive reruns. Only a top-level one is moved under its listed parent.
  const create = async (product_categories: { name: string; handle: string; parent_category_id?: string; rank: number }[]) => {
    const missing = product_categories.filter(({ handle }) => !ids.has(handle));
    if (!missing.length) return;
    const { result } = await createProductCategoriesWorkflow(container).run({
      input: { product_categories: missing.map((category) => ({ ...category, is_active: true, is_internal: false })) },
    });
    for (const row of result) ids.set(row.handle, row.id);
  };

  await create(TREE.map(({ name, handle }, rank) => ({ name, handle, rank })));
  await create(
    TREE.flatMap(({ handle, children }) =>
      children.map(([name, child], rank) => ({ name, handle: child, parent_category_id: ids.get(handle)!, rank })),
    ),
  );
  for (const { handle, children } of TREE) {
    for (const [, child] of children) {
      const row = data.find((entry) => entry.handle === child);
      if (row && !row.parent_category_id) {
        await updateProductCategoriesWorkflow(container).run({
          input: { selector: { id: row.id }, update: { parent_category_id: ids.get(handle)! } },
        });
      }
    }
  }
}
