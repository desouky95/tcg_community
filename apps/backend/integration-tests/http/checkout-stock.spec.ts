import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils";
import {
  createInventoryLevelsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows";
import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { updateMissingListWorkflow } from "../../src/workflows/missing-list";
import { guestCheckoutProof, guestCheckoutProofKey } from "../../src/lib/guest-checkout-proof";

const checkoutKey = "checkout-integration-key";
const email = "checkout@example.invalid";

medusaIntegrationTestRunner({
  env: {
    BACKEND_MEDUSA_CHECKOUT_KEY: checkoutKey,
    BACKEND_NEXT_PULL_SERVICE_KEY: "guest-proof-integration-key",
  },
  testSuite: ({ api, getContainer }) => {
    jest.setTimeout(120_000);

    /** One unit in stock, already in two guest carts. */
    async function lastUnitInTwoCarts() {
      const container = getContainer();
      const customer = await container.resolve(Modules.CUSTOMER).createCustomers({ email, has_account: false });
      const { result: [region] } = await createRegionsWorkflow(container).run({ input: { regions: [
        { name: "Stock", currency_code: "egp", payment_providers: ["pp_system_default"] },
      ] } });
      const channel = await container.resolve(Modules.SALES_CHANNEL).createSalesChannels({ name: "Stock" });
      const location = await container.resolve(Modules.STOCK_LOCATION).createStockLocations({ name: "Stock" });
      await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: location.id, add: [channel.id] } });
      const key = await container.resolve(Modules.API_KEY).createApiKeys({
        title: "Stock", type: "publishable", created_by: "checkout-stock",
      });
      const { result: [product] } = await createProductsWorkflow(container).run({ input: { products: [{
        title: "Last sticker", status: ProductStatus.PUBLISHED,
        metadata: { type: "missing_list", location_id: location.id },
        options: [{ title: "Card", values: ["1"] }],
        variants: [{ title: "Sticker 1", options: { Card: "1" }, manage_inventory: true, prices: [],
          metadata: { card_number: "1", active: true, quantity: 1 } }],
      }] } });
      const variant_id = product.variants[0].id;
      const { data: [variant] } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
        entity: "product_variant", fields: ["inventory_items.inventory_item_id"], filters: { id: variant_id },
      });
      const inventory_item_id = variant.inventory_items![0]!.inventory_item_id;
      await createInventoryLevelsWorkflow(container).run({ input: { inventory_levels: [
        { inventory_item_id, location_id: location.id, stocked_quantity: 1 },
      ] } });

      const carts = container.resolve(Modules.CART);
      const ids: string[] = [];
      for (let i = 0; i < 2; i++) {
        const cart = await carts.createCarts({
          email, customer_id: customer.id, region_id: region.id, sales_channel_id: channel.id, currency_code: "egp",
          items: [{ title: "Sticker 1", variant_id, quantity: 1, unit_price: 0, requires_shipping: false }],
        });
        await carts.updateCarts(cart.id, { metadata: { [guestCheckoutProofKey]: guestCheckoutProof(cart.id, customer.id, email) } });
        ids.push(cart.id);
      }
      const complete = (cartId: string) => api.post(`/store/carts/${cartId}/complete`, {}, {
        headers: {
          "x-publishable-api-key": key.token,
          authorization: `Bearer ${checkoutKey}`,
          "x-next-pull-checkout-customer": customer.id,
        },
        validateStatus: () => true,
      });
      const outcome = async () => {
        const [level] = await container.resolve(Modules.INVENTORY).listInventoryLevels({ inventory_item_id });
        const orders = await container.resolve(Modules.ORDER).listOrders({}, { select: ["id"] });
        return { orders: orders.length, reserved: Number(level.reserved_quantity) };
      };
      const setQuantity = (quantity: number) => updateMissingListWorkflow(container).run({
        input: { product_id: product.id, cards: [{ id: variant_id, quantity, expected_quantity: 1 }] },
      });
      return { ids, complete, outcome, setQuantity };
    }

    it("rejects a sold-out cart without creating an order", async () => {
      const { ids: [first, second], complete, outcome, setQuantity } = await lastUnitInTwoCarts();
      const placed = await complete(first);
      expect(placed.status).toBe(200);
      const rejected = await complete(second);
      expect(rejected.status).toBe(400);
      expect(rejected.data.message).toMatch(/not enough stock/i);
      expect(await outcome()).toEqual({ orders: 1, reserved: 1 });

      // An order that was created and then undone would leave a gap in the order numbers.
      await setQuantity(2);
      const retried = await complete(second);
      expect(retried.status).toBe(200);
      expect(retried.data.order.display_id).toBe(placed.data.order.display_id + 1);
    });

    it("keeps one order when two shoppers buy the last unit at once", async () => {
      const { ids, complete, outcome } = await lastUnitInTwoCarts();
      const statuses = (await Promise.all(ids.map(complete))).map(({ status }) => status).sort();
      expect(statuses).toEqual([200, 400]);
      expect(await outcome()).toEqual({ orders: 1, reserved: 1 });
    });

    it("does not let staff lower a card below its reserved units", async () => {
      const { ids: [first], complete, setQuantity } = await lastUnitInTwoCarts();
      expect((await complete(first)).status).toBe(200);
      await expect(setQuantity(0)).rejects.toMatchObject({
        message: expect.stringContaining("Card 1: quantity can't go below the 1 reserved"),
      });
      await setQuantity(2);
    });
  },
});
