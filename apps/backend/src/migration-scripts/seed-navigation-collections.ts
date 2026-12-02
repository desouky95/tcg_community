import type { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createCollectionsWorkflow } from "@medusajs/medusa/core-flows";

// Collections the storefront navigation links to (`/collections/<handle>`). Handles must match the navigation exactly.
const COLLECTIONS = [
  ["Match Attax", "match-attax"],
  ["Premier League Flagship", "premier-league-flagship"],
  ["Chrome", "chrome"],
  ["Merlin", "merlin"],
  ["Adrenalyn XL", "adrenalyn-xl"],
  ["Prizm", "prizm"],
  ["World Cup Stickers", "world-cup-stickers"],
  ["Premier League Stickers", "premier-league-stickers"],
] as const;

export default async function seedNavigationCollections({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product_collection",
    fields: ["handle"],
    filters: { handle: COLLECTIONS.map(([, handle]) => handle) },
  });
  // Existing handles are left untouched, so admin edits survive reruns.
  const missing = COLLECTIONS.filter(([, handle]) => !data.some((row) => row.handle === handle));
  if (missing.length) {
    await createCollectionsWorkflow(container).run({
      input: { collections: missing.map(([title, handle]) => ({ title, handle })) },
    });
  }
}
