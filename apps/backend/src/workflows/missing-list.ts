import type { IInventoryService, ILockingModule, SearchTypes, UpdateInventoryLevelInput } from '@medusajs/framework/types'
import { createStep, createWorkflow, StepResponse, WorkflowResponse, transform } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError, Modules, ProductStatus } from "@medusajs/framework/utils"
import { createProductsWorkflow, createInventoryLevelsWorkflow, updateProductVariantsWorkflow } from "@medusajs/medusa/core-flows"
import { CARD_CATALOG_MODULE } from "../modules/card-catalog"
import CardCatalogService from "../modules/card-catalog/service"
import type { CreateMissingList, UpdateMissingList } from "../api/admin/missing-lists/validators"

const prepare = createStep("prepare", async (input: CreateMissingList, { container }) => {
  const keys = input.cards.map(c => input.collection_id ? c.id : c.number.toLocaleLowerCase())
  if (keys.some(k => !k) || new Set(keys).size !== keys.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Cards must have unique identities")
  const query = container.resolve<SearchTypes.SearchIngestionContext['container']['query']>(ContainerRegistrationKeys.QUERY)
  const { data: locations } = await query.graph({ entity: "stock_location", fields: ["id"], filters: { id: input.location_id } })
  if (!locations.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Stock location not found")
  const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"], filters: { id: input.shipping_profile_id } })
  if (!profiles.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Shipping profile not found")
  let cards: (CreateMissingList['cards'][number] & { section?: string | null; type?: string | null })[] = input.cards.map(c => input.collection_id ? c : { ...c, id: undefined })
  let collectionName: string | undefined
  if (input.collection_id) {
    const catalog = container.resolve<CardCatalogService>(CARD_CATALOG_MODULE)
    const [collection, catalogCards] = await Promise.all([catalog.retrieveCollection(input.collection_id), catalog.retrieveCards(keys as string[])])
    const byId = new Map(catalogCards.map(c => [c.id, c]))
    if (keys.some(id => !byId.has(id!) || byId.get(id!)!.collection_id !== input.collection_id)) throw new MedusaError(MedusaError.Types.INVALID_DATA, "A card is missing or belongs to another collection")
    collectionName = collection.name
    cards = cards.map(c => { const card = byId.get(c.id!)!; return { ...c, number: card.number, name: card.name, section: card.section ?? null, type: card.rarity ?? null } })
  }
  return new StepResponse({ ...input, cards, collectionName })
})

const inventoryInput = createStep("inventory-input", async (input: { productId: string; locationId: string }, { container }) => {
  const query = container.resolve<SearchTypes.SearchIngestionContext['container']['query']>(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "product_variant", fields: ["id", "metadata", "inventory_items.inventory_item_id"], filters: { product_id: input.productId } })
  const levels = data.map((v: any) => {
    if (v.inventory_items?.length !== 1) throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Variant inventory item not found")
    return { inventory_item_id: v.inventory_items[0].inventory_item_id, location_id: input.locationId, stocked_quantity: v.metadata.active ? v.metadata.quantity : 0 }
  })
  return new StepResponse({ inventory_levels: levels })
})

export const createMissingListWorkflow = createWorkflow("create-missing-list", function (input: CreateMissingList) {
  const prepared = prepare(input)
  const productInput = transform({ prepared }, ({ prepared }) => ({ products: [{
    title: prepared.title, status: ProductStatus.DRAFT, shipping_profile_id: prepared.shipping_profile_id,
    metadata: { type: "missing_list", location_id: prepared.location_id, catalog_collection_id: prepared.collection_id ?? null, catalog_collection_name: prepared.collectionName ?? null },
    options: [{ title: "Card", values: prepared.cards.map((c, i) => c.id ?? String(i + 1)) }],
    variants: prepared.cards.map((c, i) => ({ title: `${c.number} — ${c.name}`, variant_rank: i, options: { Card: c.id ?? String(i + 1) }, prices: [{ currency_code: "egp", amount: c.price }], manage_inventory: true, allow_backorder: false, metadata: { card_number: c.number, card_name: c.name, catalog_card_id: c.id ?? null, card_section: c.section ?? null, card_type: c.type ?? null, active: c.active, quantity: c.quantity, price: c.price } })),
  }] }))
  const products = createProductsWorkflow.runAsStep({ input: productInput })
  const ids = transform({ products, prepared }, ({ products, prepared }) => ({ productId: products[0].id, locationId: prepared.location_id }))
  const inventory = inventoryInput(ids)
  createInventoryLevelsWorkflow.runAsStep({ input: inventory })
  return new WorkflowResponse(products[0])
})

const prepareUpdate = createStep("prepare-update", async (input: UpdateMissingList & { product_id: string }, { container }) => {
  const query = container.resolve<SearchTypes.SearchIngestionContext['container']['query']>(ContainerRegistrationKeys.QUERY)
  const { data: products } = await query.graph({ entity: "product", fields: ["id", "metadata"], filters: { id: input.product_id } })
  const product = products[0]
  if (!product || product.metadata?.type !== "missing_list") throw new MedusaError(MedusaError.Types.NOT_FOUND, "Missing-list product not found")
  const ids = input.cards.map(c => c.id)
  if (new Set(ids).size !== ids.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Duplicate cards")
  const { data: variants } = await query.graph({ entity: "product_variant", fields: ["id", "metadata", "inventory_items.inventory_item_id", "inventory_items.inventory.location_levels.id", "inventory_items.inventory.location_levels.location_id"], filters: { product_id: input.product_id } })
  const byId = new Map(variants.map((v: any) => [v.id, v]))
  const location = String(product.metadata.location_id)
  const updates = input.cards.map(c => {
    const v: any = byId.get(c.id)
    const item = v?.inventory_items?.[0]
    const level = item?.inventory?.location_levels?.find((l: any) => l.location_id === location)
    if (!v || !level || v.inventory_items.length !== 1) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Card or inventory level not found")
    return { card: c, variant: v, item, level }
  })
  return new StepResponse({ updates, location })
})
type StockEdit = {
  card: { id: string; active: boolean; quantity: number };
  previous: Required<Pick<UpdateInventoryLevelInput, "id" | "stocked_quantity" | "inventory_item_id" | "location_id">>;
  next: StockEdit["previous"];
};

// Use the same inventory item locks as fulfillment. Check stock after taking the lock.
type StockInput = { updates: {
  card: UpdateMissingList["cards"][number]; variant: { metadata: Record<string, unknown> };
  item: { inventory_item_id: string }; level: { id: string };
}[] };

const updateMissingListStock = createStep<StockInput, StockEdit["card"][], StockEdit[]>("update-missing-list-stock", async (input, { container }) => {
  const edits = input.updates.filter(({ card }) => card.quantity !== undefined || card.active !== undefined);
  if (!edits.length) return new StepResponse<StockEdit["card"][], StockEdit[]>([], []);
  const inventory = container.resolve<IInventoryService>(Modules.INVENTORY);
  const locking = container.resolve<ILockingModule>(Modules.LOCKING);
  const applied = await locking.execute([...new Set(edits.map(({ item }) => item.inventory_item_id))].sort(), async () => {
    const levels = await inventory.listInventoryLevels({ id: edits.map(({ level }) => level.id) });
    const byId = new Map<string, (typeof levels)[number]>(levels.map(level => [level.id, level]));
    const applied: StockEdit[] = edits.map(({ card, variant, level }) => {
      const current = byId.get(level.id);
      if (!current) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Inventory level not found");
      const stocked = Number(current.stocked_quantity);
      const quantity = variant.metadata.active ? stocked : Number(variant.metadata.quantity);
      if (card.expected_quantity !== quantity)
        throw new MedusaError(MedusaError.Types.CONFLICT, "Card stock changed. Reload before editing stock.");
      const nextQuantity = card.quantity ?? quantity;
      const active = card.active ?? Boolean(variant.metadata.active);
      // Placed orders already hold the reserved units. A card already below them may stay there or be restocked.
      // Same rule as minQuantity on the Manage cards page.
      const reserved = Number(current.reserved_quantity);
      const minimum = variant.metadata.active ? Math.min(reserved, quantity) : reserved;
      if (active && nextQuantity < minimum)
        throw new MedusaError(MedusaError.Types.NOT_ALLOWED,
          `Card ${variant.metadata.card_number}: quantity can't go below the ${reserved} reserved for open orders. Fulfill or cancel those orders first.`);
      const identity = { id: level.id, inventory_item_id: current.inventory_item_id, location_id: current.location_id };
      return {
        card: { id: card.id, active, quantity: nextQuantity },
        previous: { ...identity, stocked_quantity: stocked },
        next: { ...identity, stocked_quantity: active ? nextQuantity : 0 },
      };
    });
    await inventory.updateInventoryLevels(applied.map(({ next }) => next));
    return applied;
  });
  return new StepResponse(applied.map(({ card }) => card), applied);
}, async (applied: StockEdit[] | undefined, { container }) => {
  if (!applied?.length) return;
  const inventory = container.resolve<IInventoryService>(Modules.INVENTORY);
  await container.resolve<ILockingModule>(Modules.LOCKING).execute(
    [...new Set(applied.map(({ previous }) => previous.inventory_item_id))].sort(),
    async () => {
      for (const { previous, next } of applied) {
        const current = await inventory.retrieveInventoryLevel(previous.id);
        // Preserve intervening fulfillment or restocks when rolling back this edit.
        const delta = previous.stocked_quantity - next.stocked_quantity;
        await inventory.updateInventoryLevels([{ ...previous, stocked_quantity: Number(current.stocked_quantity) + delta }]);
      }
    },
  );
});

export const updateMissingListWorkflow = createWorkflow("update-missing-list", function (input: UpdateMissingList & { product_id: string }) {
  const prepared = prepareUpdate(input);
  const stock = updateMissingListStock(prepared);
  const variants = transform({ prepared, stock }, ({ prepared, stock }) => {
    const byId = new Map(stock.map(({ id, ...fields }) => [id, fields]));
    return { product_variants: prepared.updates.map(({ card, variant }) => ({
      id: card.id,
      ...(card.price === undefined ? {} : { prices: [{ currency_code: "egp", amount: card.price }] }),
      metadata: { ...variant.metadata, ...byId.get(card.id), ...(card.price === undefined ? {} : { price: card.price }) },
    })) };
  });
  updateProductVariantsWorkflow.runAsStep({ input: variants });
  return new WorkflowResponse({ success: true });
});
