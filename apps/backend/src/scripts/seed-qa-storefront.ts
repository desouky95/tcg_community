import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import type { ExecArgs } from "@medusajs/framework/types";
import {
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createPriceListsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createPromotionsWorkflow,
} from "@medusajs/medusa/core-flows";

/**
 * Dev-only QA data for breadcrumbs and promotion badges (SHOP-002, SHOP-003, CAT-018).
 * Re-runnable: skips what already exists. `npx medusa exec ./src/scripts/seed-qa-storefront.ts`
 */
export default async function seedQaStorefront({ container }: ExecArgs) {
  if (process.env.NODE_ENV === "production") throw new Error("QA seed is dev-only");
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const find = async (entity: string, filters: Record<string, unknown>, fields = ["id"]) =>
    (await query.graph({ entity, fields, filters })).data[0] as any;

  // Category tree: QA Root › QA Mid › QA Leaf.
  let parent: string | null = null;
  const categoryIds: string[] = [];
  for (const name of ["QA Root", "QA Mid", "QA Leaf"]) {
    const handle = name.toLowerCase().replace(" ", "-");
    let category = await find("product_category", { handle });
    if (!category) {
      const { result } = await createProductCategoriesWorkflow(container).run({
        input: { product_categories: [{ name, handle, parent_category_id: parent, is_active: true }] },
      });
      category = result[0];
    }
    categoryIds.push(category.id);
    parent = category.id;
  }

  let collection = await find("product_collection", { handle: "qa-collection" });
  if (!collection) {
    const { result } = await createCollectionsWorkflow(container).run({
      input: { collections: [{ title: "QA Collection", handle: "qa-collection" }] },
    });
    collection = result[0];
  }

  const { data: channels } = await query.graph({ entity: "sales_channel", fields: ["id"] });
  const location = await find("stock_location", {});
  if (!location) throw new Error("No stock location: create one in the admin first");

  // Missing list with 16 cards: 1-3 automatic 15% off, 4-6 code promotion, 7-12 buy, 12-16 gift.
  let product = await find("product", { handle: "qa-missing-list" });
  if (!product) {
    const numbers = Array.from({ length: 16 }, (_, index) => String(index + 1));
    const { result } = await createProductsWorkflow(container).run({
      input: {
        products: [{
          title: "QA Missing List — A Very Long Album Title To Check Breadcrumb Truncation",
          handle: "qa-missing-list",
          status: "published",
          collection_id: collection.id,
          category_ids: [categoryIds[2]],
          sales_channels: channels.map(({ id }) => ({ id })),
          metadata: { type: "missing_list", location_id: location.id },
          options: [{ title: "Card", values: numbers }],
          variants: numbers.map((number) => ({
            title: `#${number}`,
            sku: `QA-ML-${number}`,
            options: { Card: number },
            manage_inventory: true,
            prices: [{ amount: 20, currency_code: "egp" }],
            metadata: { card_number: number, card_name: `QA Card ${number}`, active: true },
          })),
        }],
      },
    });
    product = result[0];
    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: ["inventory_items.inventory_item_id"],
      filters: { product_id: product.id },
    });
    await createInventoryLevelsWorkflow(container).run({
      input: {
        inventory_levels: variants.flatMap((variant: any) => variant.inventory_items.map((item: any) => ({
          inventory_item_id: item.inventory_item_id,
          location_id: location.id,
          stocked_quantity: 20,
        }))),
      },
    });
  }

  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "metadata"],
    filters: { product_id: product.id },
  });
  const ids = (...numbers: number[]) =>
    variants.filter((variant: any) => numbers.includes(Number(variant.metadata?.card_number))).map((variant: any) => variant.id);
  const variantRule = (values: string[]) => [{ attribute: "items.variant_id", operator: "in" as const, values }];

  const promotions = [
    {
      code: "QA-AUTO15", type: "standard", is_automatic: true,
      application_method: { type: "percentage", target_type: "items", allocation: "each", value: 15, max_quantity: 10, target_rules: variantRule(ids(1, 2, 3)) },
    },
    {
      code: "QA-CODE10", type: "standard", is_automatic: false, metadata: { show_on_storefront: "true" },
      application_method: { type: "percentage", target_type: "items", allocation: "each", value: 10, max_quantity: 10, target_rules: variantRule(ids(4, 5, 6)) },
    },
    {
      code: "QA-BUY2GIFT", type: "buyget", is_automatic: true, metadata: { allow_partial_gifts: "true" },
      application_method: {
        type: "percentage", target_type: "items", allocation: "each", value: 100,
        buy_rules_min_quantity: 2, apply_to_quantity: 2, max_quantity: 4,
        buy_rules: variantRule(ids(7, 8, 9, 10, 11, 12)),
        target_rules: variantRule(ids(12, 13, 14, 15, 16)),
      },
    },
  ];
  for (const promotion of promotions) {
    if (await find("promotion", { code: promotion.code })) continue;
    await createPromotionsWorkflow(container).run({ input: { promotionsData: [{ ...promotion, status: "active" } as any] } });
  }

  // Sale cards: a "sale" price list lowers each base price, so cards show the old price struck through.
  // Amounts span short to long so narrow mobile cards wrap (SHOP-002).
  const saleItems = [
    { handle: "qa-sale-pack", title: "QA Sale Pack", amount: 150, sale: 120 },
    { handle: "qa-sale-box", title: "QA Sale Booster Box", amount: 1500, sale: 1250 },
    { handle: "qa-sale-case", title: "QA Sale Sealed Case — Long Title To Check Card Wrapping", amount: 12500, sale: 9999 },
  ];
  const saleVariants: { variant_id: string; amount: number }[] = [];
  for (const item of saleItems) {
    let saleProduct = await find("product", { handle: item.handle });
    if (!saleProduct) {
      const { result } = await createProductsWorkflow(container).run({
        input: {
          products: [{
            title: item.title,
            handle: item.handle,
            status: "published",
            collection_id: collection.id,
            category_ids: [categoryIds[2]],
            sales_channels: channels.map(({ id }) => ({ id })),
            options: [{ title: "Default", values: ["Default"] }],
            variants: [{
              title: "Default",
              sku: item.handle.toUpperCase(),
              options: { Default: "Default" },
              manage_inventory: false,
              prices: [{ amount: item.amount, currency_code: "egp" }],
            }],
          }],
        },
      });
      saleProduct = result[0];
    }
    const { data: [variant] } = await query.graph({ entity: "product_variant", fields: ["id"], filters: { product_id: saleProduct.id } });
    saleVariants.push({ variant_id: variant.id, amount: item.sale });
  }
  if (!(await find("price_list", { title: "QA Sale" }))) {
    await createPriceListsWorkflow(container).run({
      input: {
        price_lists_data: [{
          title: "QA Sale",
          description: "Dev-only sale for checking struck-through card prices",
          type: "sale",
          status: "active",
          prices: saleVariants.map((price) => ({ ...price, currency_code: "egp" })),
        }],
      },
    });
  }

  logger.info(`QA data ready: /shop/${product.id}, /categories/qa-leaf, /collections/qa-collection, sale cards: ${saleItems.map((item) => item.title).join(", ")}`);
}
