import { Modules } from "@medusajs/framework/utils";
import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import { guestCheckoutProof, guestCheckoutProofKey } from "../../src/lib/guest-checkout-proof";

const checkoutKey = "checkout-integration-key";
const customerLinkKey = "guest-proof-integration-key";
const email = "checkout@example.invalid";

medusaIntegrationTestRunner({
  env: {
    BACKEND_MEDUSA_CHECKOUT_KEY: checkoutKey,
    BACKEND_NEXT_PULL_SERVICE_KEY: customerLinkKey,
  },
  testSuite: ({ api, getContainer }) => {
    jest.setTimeout(120_000);

    it("requires storefront authorization and a guest proof for the current cart", async () => {
      const container = getContainer();
      const carts = container.resolve(Modules.CART);
      const customer = await container.resolve(Modules.CUSTOMER).createCustomers({
        email,
        has_account: false,
      });
      const region = await container.resolve(Modules.REGION).createRegions({
        name: "Checkout integration",
        currency_code: "egp",
      });
      const channel = await container.resolve(Modules.SALES_CHANNEL).createSalesChannels({
        name: "Checkout integration",
      });
      const key = await container.resolve(Modules.API_KEY).createApiKeys({
        title: "Checkout integration",
        type: "publishable",
        created_by: "checkout-integration",
      });
      const cart = await carts.createCarts({
        email,
        customer_id: customer.id,
        region_id: region.id,
        sales_channel_id: channel.id,
        currency_code: "egp",
        items: [{ title: "Digital sample", quantity: 1, unit_price: 0, requires_shipping: false }],
      });

      const complete = (cartId: string, headers: Record<string, string>) => api.post(
        `/store/carts/${cartId}/complete`, {},
        { headers: { "x-publishable-api-key": key.token, ...headers }, validateStatus: () => true },
      );
      expect((await complete(cart.id, {})).status).toBe(401);

      const account = await container.resolve(Modules.CUSTOMER).createCustomers({
        email,
        has_account: true,
      });
      const accountCart = await carts.createCarts({
        email,
        customer_id: account.id,
        region_id: region.id,
        sales_channel_id: channel.id,
        currency_code: "egp",
      });
      expect((await complete(accountCart.id, {})).status).toBe(401);

      const authorized = {
        authorization: `Bearer ${checkoutKey}`,
        "x-next-pull-checkout-customer": customer.id,
      };
      expect((await complete(cart.id, { ...authorized, "x-next-pull-checkout-customer": "cus_other" })).status).toBe(409);

      for (const proof of [undefined, guestCheckoutProof("cart_other", customer.id, email)]) {
        if (proof) await carts.updateCarts(cart.id, { metadata: { [guestCheckoutProofKey]: proof } });
        const rejected = await complete(cart.id, authorized);
        expect(rejected.status).toBeGreaterThanOrEqual(400);
        expect(rejected.data.message).toMatch(/verify your checkout email/i);
      }

      const link = await api.post(
        "/store/community/customer-link",
        { guest: true, external_id: "1", email, cart_id: cart.id },
        { headers: { "x-publishable-api-key": key.token, "x-next-pull-service-key": customerLinkKey } },
      );
      expect(link.data.customer.id).toBe(customer.id);
      const completed = await complete(cart.id, authorized);
      expect(completed.status).toBe(200);
      expect(completed.data.type).toBe("order");
    });
  },
});
