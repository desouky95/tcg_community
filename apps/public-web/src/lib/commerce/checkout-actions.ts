"use server";

import { cookies, headers } from "next/headers";
import { checkoutReview } from "./checkout-review";
import type { HttpTypes } from "@medusajs/types";
import { sdk } from "../clients/medusa";
import { getStorefrontUserId } from "../clients/adonis.server";
import { retrieveCartWithCustomer } from "./cart-customer.server";

const COOKIE = "next_pull_cart";
const NO_PAYMENT_METHOD = "No payment method is available for these items";
const PAYMENT_UNAVAILABLE =
  "The selected payment method is no longer available for these items. Choose another payment method.";

function cartPaymentOptions(id: string) {
  return sdk.client.fetch<{
    payment_providers: HttpTypes.StorePaymentProvider[];
    instapay: { instapay_url: string; whatsapp_number: string } | null;
    shipping_rule: { shipping_option: string } | null;
    promotion_rule: { code: string } | null;
    shipping_rules: Record<string, string[]>;
  }>(`/store/carts/${encodeURIComponent(id)}/payment-providers`, { cache: "no-store" });
}

function paymentUnavailable(error: unknown) {
  return error instanceof Error &&
    (error.message === NO_PAYMENT_METHOD || error.message === PAYMENT_UNAVAILABLE)
    ? { kind: "payment-unavailable" as const, message: error.message }
    : null;
}

type PlacedOrder = { display_id: number; provider_id: string | null };

const NOT_PLACED = "Your order was not placed. Check your cart and try again, or contact support.";

/** Shopper text for a completion Medusa rejected, so no order exists. */
function rejectionMessage(status: number, message: string) {
  if (status === 401) return "Checkout is temporarily unavailable. Your order was not placed.";
  // Written for shoppers by our own Medusa code.
  if (/is no longer available in the quantity|is coming soon and cannot|^Remove legacy card-sale/.test(message)) return message;
  if (/shipping profiles|^No shipping method/.test(message))
    return "Your order was not placed: the items in your cart can’t be delivered together with this delivery method. Order them separately or contact support.";
  if (/stock location|inventory/.test(message))
    return "Your order was not placed: an item in your cart is unavailable. Update your cart and try again.";
  if (/^Promotion usage exceeds/.test(message))
    return "Your order was not placed: a promotion in your cart has reached its limit. Remove the promo code and try again.";
  if (/^Verify your checkout email/.test(message))
    return "Your order was not placed: we couldn’t verify your contact details. Contact support to place it.";
  return NOT_PLACED;
}

/** The order placed from this cart, null when there is none, or undefined when Medusa can’t tell us. */
async function findPlacedOrder(id: string, headers: Record<string, string>) {
  try {
    const { order } = await sdk.client.fetch<{ order: PlacedOrder | null }>(
      `/store/carts/${encodeURIComponent(id)}/reviewed-completion`, { headers, cache: "no-store" },
    );
    return order;
  } catch {
    return undefined;
  }
}

async function orderPlaced(order: PlacedOrder) {
  (await cookies()).delete(COOKIE);
  return { kind: "order" as const, displayId: order.display_id, providerId: order.provider_id };
}

async function cartId() {
  return (await cookies()).get(COOKIE)?.value;
}

export async function checkoutCart() {
  const id = await cartId();
  if (!id) return { kind: "empty" as const };
  try {
    const { cart } = await sdk.store.cart.retrieve(id);
    if (cart.completed_at) return { kind: "completed" as const };
    if (!cart.items?.length) return { kind: "empty" as const };
    return { kind: "ready" as const, cart };
  } catch {
    return {
      kind: "error" as const,
      message: "Your cart is temporarily unavailable. Please try again.",
    };
  }
}

/** Guest email already linked to the current cart, so a reload reopens at Delivery. Medusa still checks the proof at completion. */
export async function guestCheckoutEmail() {
  const id = await cartId();
  if (!id) return null;
  try {
    const { customer, ...cart } = await retrieveCartWithCustomer(id);
    return customer?.has_account === false &&
      customer.metadata?.next_pull_guest_id &&
      cart.metadata?.next_pull_guest_checkout &&
      cart.email
      ? cart.email.toLowerCase()
      : null;
  } catch {
    return null;
  }
}

export async function getInstapayHandoff() {
  const result = await checkoutCart();
  if (result.kind !== "ready") return null;

  const { cart } = result;
  if (
    !cart.region_id ||
    cart.currency_code !== "egp" ||
    cart.shipping_address?.country_code?.toLowerCase() !== "eg" ||
    !cart.shipping_methods?.length ||
    cart.total == null ||
    !Number.isFinite(cart.total) ||
    cart.total <= 0
  )
    return null;

  try {
    const { instapay } = await cartPaymentOptions(cart.id);
    return instapay ? { total: cart.total, ...instapay } : null;
  } catch {
    return null;
  }
}

export async function saveContact(input: unknown) {
  const id = await cartId();
  const email = typeof input === "string" ? input.trim() : "";
  if (!id || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { kind: "error" as const, message: "Enter a valid email address." };
  try {
    const { cart } = await sdk.store.cart.update(id, { email });
    return { kind: "ready" as const, cart };
  } catch {
    return {
      kind: "error" as const,
      message: "We couldn’t save your contact details. Please try again.",
    };
  }
}

const PROMO_MESSAGES: Record<number, string> = {
  400: "This code isn’t valid.",
  422: "This code doesn’t apply to your cart.",
  429: "Too many attempts. Try again in 15 minutes.",
};

async function promoCodeRequest(method: "POST" | "DELETE", code?: string) {
  const id = await cartId();
  const checkoutKey = process.env.PUBLIC_WEB_MEDUSA_CHECKOUT_KEY;
  if (!id || !checkoutKey)
    return { kind: "error" as const, message: "Promo codes are unavailable right now." };
  const forwarded = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
  try {
    await sdk.client.fetch(`/store/carts/${id}/promo-code`, {
      method,
      body: code === undefined ? undefined : { code },
      headers: {
        authorization: `Bearer ${checkoutKey}`,
        "x-next-pull-client-ip": forwarded || (await headers()).get("x-real-ip") || "",
      },
    });
    const { cart } = await sdk.store.cart.retrieve(id);
    // A code can limit payment methods, so refresh them once delivery is chosen.
    const payment = cart.shipping_methods?.length
      ? await cartPaymentOptions(id).then(({ payment_providers, promotion_rule }) => ({
        providers: payment_providers,
        promotionRule: promotion_rule?.code ?? "",
      }), () => undefined)
      : undefined;
    return { kind: "ready" as const, cart, payment };
  } catch (error) {
    const status = (error as { status?: number }).status ?? 0;
    return {
      kind: "error" as const,
      message: PROMO_MESSAGES[status] ?? "Promo codes are unavailable right now. Try again.",
    };
  }
}

/** Applies one code, matched case-insensitively; it replaces any code already on the cart. */
export async function applyPromoCode(input: unknown) {
  const code = typeof input === "string" ? input.trim() : "";
  if (!code || code.length > 50)
    return { kind: "error" as const, message: "Enter a promo code." };
  return promoCodeRequest("POST", code);
}

export async function removePromoCode() {
  return promoCodeRequest("DELETE");
}

export type CheckoutAddress = {
  first_name: string;
  last_name: string;
  address_1: string;
  address_2: string;
  city: string;
  province: string;
  postal_code: string;
  country_code: string;
  phone: string;
};

function isCheckoutAddress(value: unknown): value is CheckoutAddress {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    [
      "first_name",
      "last_name",
      "address_1",
      "address_2",
      "city",
      "province",
      "postal_code",
      "country_code",
      "phone",
    ].every((key) => typeof (value as Record<string, unknown>)[key] === "string")
  );
}

export async function saveAddress(input: unknown) {
  const id = await cartId();
  if (!id || !isCheckoutAddress(input))
    return {
      kind: "error" as const,
      message:
        "Complete your name, address, city, and two-letter country code.",
    };
  const address = input;
  if (!address.phone.trim())
    return { kind: "error" as const, message: "Enter a delivery phone number." };
  if (
    !address.first_name.trim() ||
    !address.last_name.trim() ||
    !address.address_1.trim() ||
    !address.city.trim() ||
    !/^[a-z]{2}$/i.test(address.country_code.trim())
  )
    return {
      kind: "error" as const,
      message:
        "Complete your name, address, city, and two-letter country code.",
    };
  try {
    const normalized = {
      ...address,
      country_code: address.country_code.trim().toLowerCase(),
      phone: address.phone.trim(),
    };
    const { cart } = await sdk.store.cart.update(id, {
      shipping_address: normalized,
      billing_address: normalized,
    });
    const [{ shipping_options }, paymentRules] = await Promise.all([
      sdk.store.fulfillment.listCartOptions({ cart_id: id }),
      // Only a hint for the Delivery step: Medusa enforces the rules at payment and completion.
      cartPaymentOptions(id).then(({ shipping_rules }) => shipping_rules ?? {}, () => ({})),
    ]);
    const options = await Promise.all(
      shipping_options.map(async (option) => {
        if (option.price_type !== "calculated") return option;
        try {
          return (
            await sdk.store.fulfillment.calculate(option.id, { cart_id: id })
          ).shipping_option;
        } catch {
          return null;
        }
      }),
    );
    return {
      kind: "ready" as const,
      cart,
      options: options.filter(
        (option): option is HttpTypes.StoreCartShippingOption =>
          option !== null,
      ),
      paymentRules: paymentRules as Record<string, string[]>,
    };
  } catch {
    return {
      kind: "error" as const,
      message:
        "We couldn’t find delivery options for this address. Check your details and try again.",
    };
  }
}

export async function selectShipping(optionId: string) {
  const id = await cartId();
  if (!id || !optionId)
    return { kind: "error" as const, message: "Choose a delivery method." };
  try {
    const { cart } = await sdk.store.cart.addShippingMethod(id, {
      option_id: optionId,
    });
    if (!cart.region_id) throw new Error("Missing region");
    const { payment_providers: providers, instapay, shipping_rule, promotion_rule } = await cartPaymentOptions(id);
    return {
      kind: "ready" as const,
      cart,
      providers,
      instapay,
      shippingRule: shipping_rule?.shipping_option ?? "",
      promotionRule: promotion_rule?.code ?? "",
    };
  } catch {
    return {
      kind: "error" as const,
      message: "This delivery method is unavailable. Please try again.",
    };
  }
}

export async function selectPayment(providerId: string) {
  const id = await cartId();
  if (!id || typeof providerId !== "string" || !providerId)
    return {
      kind: "error" as const,
      message: "Choose an available payment method.",
    };
  try {
    const { cart } = await sdk.store.cart.retrieve(id);
    if (!cart.region_id) throw new Error("Missing region");
    const { payment_providers: providers, instapay } = await cartPaymentOptions(id);
    if (!providers.some(({ id }) => id === providerId))
      return { kind: "payment-unavailable" as const, message: providers.length ? PAYMENT_UNAVAILABLE : NO_PAYMENT_METHOD };
    await sdk.store.payment.initiatePaymentSession(cart, {
      provider_id: providerId,
    });
    const updated = await sdk.store.cart.retrieve(id);
    return {
      kind: "ready" as const,
      cart: updated.cart,
      instapay,
    };
  } catch (error) {
    return paymentUnavailable(error) ?? {
      kind: "error" as const,
      message: "We couldn’t prepare payment. Please try again.",
    };
  }
}

/** Tells a rejected order from one that exists or may still be completing. No headers: completion was never requested. */
async function failedCompletion(error: unknown, id: string, headers?: Record<string, string>) {
  const unavailable = paymentUnavailable(error);
  if (unavailable) return unavailable;
  const status = (error as { status?: number }).status ?? 0;
  const message = error instanceof Error ? error.message : "";
  console.error("Checkout completion failed", { cartId: id, requested: !!headers, status, message });
  if (!headers)
    return {
      kind: "error" as const,
      message: "Checkout is temporarily unavailable. Your order was not placed. Please try again.",
    };
  if (status === 409) {
    const refreshed = await checkoutCart();
    if (refreshed.kind === "ready") return { kind: "changed" as const, cart: refreshed.cart };
  } else if (status >= 400 && status < 500 && status !== 408) {
    // This kind sends the shopper back to Delivery, so the payment session is prepared again.
    if (/^Payment/.test(message))
      return {
        kind: "payment-unavailable" as const,
        message: "Your order was not placed. Confirm delivery and choose your payment method again.",
      };
    return { kind: "error" as const, message: rejectionMessage(status, message) };
  }
  const order = await findPlacedOrder(id, headers);
  if (order) return orderPlaced(order);
  // After a 500 the attempt has ended, and Medusa reports null for an order it failed to undo. A lost or gateway response may still be completing.
  if (order === null && status === 500) return { kind: "error" as const, message: NOT_PLACED };
  return {
    kind: "uncertain" as const,
    message:
      "We couldn’t confirm whether your order was placed. Check your orders or contact support before trying again.",
  };
}

export async function placeOrder(
  expectedTotal: number,
  expectedCurrency: string,
  expectedReview: string,
  providerId: string,
) {
  const id = await cartId();
  if (!id || !Number.isFinite(expectedTotal) || !expectedCurrency)
    return {
      kind: "error" as const,
      message: "Your cart is unavailable. Return to the shop and try again.",
    };
  // Set once completion is requested; before that, a failure can’t have placed an order.
  let completionHeaders: Record<string, string> | undefined;
  try {
    const { customer, ...cart } = await retrieveCartWithCustomer(id);
    if (!cart.shipping_address?.phone?.trim())
      return { kind: "error" as const, message: "Enter a phone number in your delivery address." };
    if (customer && customer.has_account !== false) {
      const userId = await getStorefrontUserId((await cookies()).toString());
      if (
        userId === null ||
        customer.metadata?.next_pull_user_id !== String(userId)
      )
        return {
          kind: "error" as const,
          message:
            "Sign back in to the account linked to this cart to place your order.",
        };
    }
    if ((!customer || customer.has_account === false) &&
        (!customer?.metadata?.next_pull_guest_id || !cart.metadata?.next_pull_guest_checkout)) {
      return {
        kind: "error" as const,
        message: "Enter your contact details before placing your order.",
      };
    }
    if (
      cart.total !== expectedTotal ||
      cart.currency_code !== expectedCurrency ||
      checkoutReview(cart) !== expectedReview
    )
      return { kind: "changed" as const, cart };
    const checkoutKey = process.env.PUBLIC_WEB_MEDUSA_CHECKOUT_KEY;
    if (!checkoutKey || !customer?.id)
      return { kind: "error" as const, message: "Checkout is temporarily unavailable." };
    completionHeaders = {
      authorization: `Bearer ${checkoutKey}`,
      "x-next-pull-checkout-customer": customer.id,
    };
    const result = await sdk.client.fetch<PlacedOrder>(
      `/store/carts/${encodeURIComponent(id)}/reviewed-completion`, {
        method: "POST",
        body: { review: expectedReview, provider_id: providerId },
        headers: completionHeaders,
      },
    );
    return await orderPlaced(result);
  } catch (error) {
    return failedCompletion(error, id, completionHeaders);
  }
}
