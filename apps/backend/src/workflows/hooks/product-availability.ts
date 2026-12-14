import { checkoutReview } from "@tcg/api-contracts/checkout-review";
import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, MedusaError, PaymentSessionStatus } from "@medusajs/framework/utils";
import {
  addToCartWorkflow,
  completeCartWorkflow,
  createCartWorkflow,
  transferCartCustomerWorkflow,
  updateLineItemInCartWorkflow,
} from "@medusajs/medusa/core-flows";
import { assertCartPaymentProviders, getCartPaymentOptions } from "../../lib/cart-payment-providers";
import { guestCheckoutProofKey, hasGuestCheckoutProof } from "../../lib/guest-checkout-proof";

async function validateAvailability(
  items: { variant_id?: string | null }[],
  container: MedusaContainer,
) {
  const ids = [...new Set(items.map((item) => item.variant_id).filter((id): id is string => !!id))];
  if (!ids.length) return;
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "product.title", "product.type.value"],
    filters: { id: ids },
  });
  const blocked = variants.find((variant) => variant.product?.type?.value === "Coming Soon");
  if (blocked) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `${blocked.product?.title ?? "This product"} is coming soon and cannot be purchased yet. Remove it from your cart to continue.`,
    );
  }
}

addToCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  await validateAvailability(input.items ?? [], container);
});

createCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  await validateAvailability(input.items ?? [], container);
});

updateLineItemInCartWorkflow.hooks.validate(async ({ input, cart }, { container }) => {
  await validateAvailability(cart.items.filter((item: { id: string }) => item.id === input.item_id), container);
});

transferCartCustomerWorkflow.hooks.validate(async ({ input, cart }) => {
  if (cart.customer?.has_account && cart.customer_id !== input.customer_id) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This cart belongs to another account.");
  }
});

completeCartWorkflow.hooks.validate(async ({ cart, input }, { container }) => {
  if (cart.items?.some((item: { metadata?: Record<string, unknown> | null }) => item.metadata?.type === "card_sale_item")) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Remove legacy card-sale items and select cards from a Missing List.");
  }
  const customer = cart.customer;
  if (!customer?.has_account && (
    !customer?.id || !cart.email ||
    !hasGuestCheckoutProof(cart.id, customer.id, cart.email, cart.metadata?.[guestCheckoutProofKey])
  )) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Verify your checkout email before placing an order.");
  }
  // Read current product types: a product may have changed since it was added.
  await validateAvailability(cart.items ?? [], container);

  if (cart.completed_at) return;
  const { payment_providers } = await getCartPaymentOptions(cart.id, container);
  // Match the sessions Medusa considers for authorization.
  const processable = new Set<string>([
    PaymentSessionStatus.PENDING,
    PaymentSessionStatus.REQUIRES_MORE,
    PaymentSessionStatus.AUTHORIZED,
    PaymentSessionStatus.CAPTURED,
    PaymentSessionStatus.PENDING_AUTHORIZATION,
  ]);
  const providerIds = (cart.payment_collection?.payment_sessions ?? [])
    .filter(({ status }: { status: string }) => processable.has(status))
    .map(({ provider_id }: { provider_id: string }) => provider_id);
  const reviewed = (input as { reviewed?: { customer: string; provider_id: string; review: string } }).reviewed;
  if (reviewed && (customer?.id !== reviewed.customer || !cart.shipping_address?.phone?.trim() ||
    providerIds.length !== 1 || providerIds[0] !== reviewed.provider_id || checkoutReview(cart) !== reviewed.review)) {
    throw new MedusaError(MedusaError.Types.CONFLICT, "Your cart changed. Review checkout again.");
  }
  assertCartPaymentProviders(payment_providers, providerIds);
});
