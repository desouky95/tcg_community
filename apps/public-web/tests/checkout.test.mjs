import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const state = vi.hoisted(() => ({
  cookie: "cart_1",
  deleted: [],
  cart: {},
  options: [],
  providers: [],
  completionError: undefined,
  completed: undefined,
  completeCalls: 0,
  retrieveError: undefined,
  userId: null,
  userError: undefined,
  failRefresh: false,
}));
vi.mock("../src/lib/clients/adonis.server", () => ({
  getStorefrontUserId: async () => {
    if (state.userError) throw state.userError;
    return state.userId;
  },
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (state.cookie ? { value: state.cookie } : undefined),
    delete: (name) => state.deleted.push(name),
  }),
}));
vi.mock("../src/lib/clients/medusa", () => ({
  sdk: {
    client: {
      fetch: async (path) => {
        if (path.endsWith("/payment-providers")) return { payment_providers: state.providers, instapay: null };
        state.completeCalls++;
        if (state.failRefresh) state.retrieveError = new Error("unavailable");
        if (state.completionError) throw state.completionError;
        return state.completed;
      },
    },
    store: {
      cart: {
        retrieve: async () => {
          if (state.retrieveError) throw state.retrieveError;
          return { cart: state.cart };
        },
        update: async (_id, input) => ({ cart: { ...state.cart, ...input } }),
        addShippingMethod: async () => ({ cart: state.cart }),

      },
      fulfillment: {
        listCartOptions: async () => ({ shipping_options: state.options }),
        calculate: async () => {
          throw new Error("unavailable");
        },
      },
      payment: {
        listPaymentProviders: async () => ({
          payment_providers: state.providers,
        }),
        initiatePaymentSession: async () => ({}),
      },
    },
  },
}));
import { checkoutReview } from "../src/lib/commerce/checkout-review";
import {
  checkoutCart,
  saveContact,
  saveAddress,
  selectPayment,
  placeOrder,
} from "../src/lib/commerce/checkout-actions";

afterEach(() => vi.unstubAllEnvs());

beforeEach(() => {
  vi.stubEnv("PUBLIC_WEB_MEDUSA_CHECKOUT_KEY", "test-checkout-key");
  state.cookie = "cart_1";
  state.deleted = [];
  state.cart = {
    id: "cart_1",
    region_id: "reg_1",
    items: [{ id: "item" }],
    customer: { id: "cus_1", has_account: false, metadata: { next_pull_guest_id: "1" } },
    metadata: { next_pull_guest_checkout: "verified" },
    total: 100,
    currency_code: "egp",
    shipping_address: { phone: "01234567890" },
  };
  state.options = [];
  state.providers = [];
  state.completed = { display_id: 42, provider_id: "pp_system_default" };
  state.completionError = undefined;
  state.completeCalls = 0;
  state.retrieveError = undefined;
  state.userId = null;
  state.userError = undefined;
  state.failRefresh = false;
});
describe("checkout actions", () => {
  it("distinguishes empty and completed carts", async () => {
    state.cookie = undefined;
    expect((await checkoutCart()).kind).toBe("empty");
    state.cookie = "cart_1";
    state.cart.completed_at = "2026-01-01";
    expect((await checkoutCart()).kind).toBe("completed");
  });
  it("validates contact and delivery before contacting Medusa", async () => {
    expect((await saveContact("invalid")).kind).toBe("error");
    expect((await saveContact(null)).kind).toBe("error");
    expect(
      (
        await saveAddress({
          first_name: "",
          last_name: "",
          address_1: "",
          city: "",
          country_code: "",
        })
      ).kind,
    ).toBe("error");
    expect((await saveAddress(null)).kind).toBe("error");
    expect((await saveAddress({ first_name: 7 })).kind).toBe("error");
  });
  it("does not offer a calculated shipping price that failed to resolve", async () => {
    state.options = [
      { id: "flat", price_type: "flat" },
      { id: "calculated", price_type: "calculated" },
    ];
    const result = await saveAddress({
      first_name: "A",
      last_name: "B",
      address_1: "Street",
      address_2: "",
      city: "Cairo",
      province: "",
      postal_code: "",
      country_code: "EG",
      phone: "01234567890",
    });
    expect(result.kind).toBe("ready");
    expect(result.options.map((option) => option.id)).toEqual(["flat"]);
  });
  it("rejects unsupported and unconfigured payment providers", async () => {
    expect((await selectPayment("pp_other")).kind).toBe("payment-unavailable");
    expect((await selectPayment("pp_system_default")).kind).toBe("payment-unavailable");
    state.providers = [{ id: "pp_system_default" }];
    expect((await selectPayment("pp_system_default")).kind).toBe("ready");
  });
  it("requires review of a changed total and retains the cart on failure", async () => {
    expect((await placeOrder(99, "egp", checkoutReview(state.cart), "pp_system_default")).kind).toBe(
      "changed",
    );
    expect(state.completeCalls).toBe(0);
    const reviewed = checkoutReview(state.cart);
    state.cart.items[0].quantity = 2;
    expect((await placeOrder(100, "egp", reviewed, "pp_system_default")).kind).toBe("changed");
    expect(state.completeCalls).toBe(0);
    state.completionError = Object.assign(new Error("Your cart changed"), { status: 409 });
    expect(
      (await placeOrder(100, "egp", checkoutReview(state.cart), "pp_system_default")).kind,
    ).toBe("changed");
    expect(state.deleted).toEqual([]);
  });
  it("clears the cart cookie only after Medusa confirms the order", async () => {
    expect(await placeOrder(100, "egp", checkoutReview(state.cart), "pp_system_default")).toEqual({
      kind: "order",
      displayId: 42,
      providerId: "pp_system_default",
    });
    expect(state.deleted).toEqual(["next_pull_cart"]);
  });
});

// Reproduces the review-step "couldn't confirm" message when no order exists (guest, cash on delivery).
describe("place order shows uncertain although no order was placed", () => {
  const place = () => placeOrder(100, "egp", checkoutReview(state.cart), "pp_system_default");
  const medusaError = (status, message) => Object.assign(new Error(message), { status });

  it.each([
    [400, "Verify your checkout email before placing an order."],
    [400, "Remove legacy card-sale items and select cards from a Missing List."],
    [400, "Card is coming soon and cannot be purchased yet. Remove it from your cart to continue."],
    [400, "Some variant does not have the required inventory"],
    [401, "Unauthorized"],
    [422, "Payment authorization failed"],
    [500, "An unknown error occurred."],
  ])("Medusa rejects completion with %i: %s", async (status, message) => {
    state.completionError = medusaError(status, message);
    expect(await place()).toMatchObject({ kind: "uncertain" });
    expect(state.completeCalls).toBe(1);
    expect(state.deleted).toEqual([]);
  });

  it("Medusa is unreachable", async () => {
    state.completionError = new TypeError("fetch failed");
    expect(await place()).toMatchObject({ kind: "uncertain" });
  });

  it("409 whose refreshed cart cannot be read", async () => {
    state.completionError = medusaError(409, "Cart completion in progress.");
    state.failRefresh = true;
    expect(await place()).toMatchObject({ kind: "uncertain" });
  });

  it("cart cannot be read before completion", async () => {
    state.retrieveError = new Error("fetch failed");
    expect(await place()).toMatchObject({ kind: "uncertain" });
    expect(state.completeCalls).toBe(0);
  });

  it("signed-in session lookup fails before completion", async () => {
    state.cart.customer = { id: "cus_1", has_account: true, metadata: { next_pull_user_id: "7" } };
    state.userError = new Error("Invalid storefront session response");
    expect(await place()).toMatchObject({ kind: "uncertain" });
    expect(state.completeCalls).toBe(0);
  });
});
