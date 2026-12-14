import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { ExecArgs } from "@medusajs/framework/types";
import { syncInventoryTitles } from "../lib/inventory-titles";

/** One-time rename of existing inventory items: `npx medusa exec ./src/scripts/backfill-inventory-titles.ts`. */
export default async function backfillInventoryTitles({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  let renamed = 0;
  for (let skip = 0; ; skip += 100) {
    const { data } = await query.graph({ entity: "product", fields: ["id"], pagination: { skip, take: 100, order: { id: "ASC" } } });
    if (!data.length) break;
    renamed += await syncInventoryTitles(container, data.map((product) => product.id));
  }
  logger.info(`Renamed ${renamed} inventory items`);
}
