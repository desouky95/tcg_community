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

type StockCheckCart = {
  sales_channel_id?: string | null;
  items?: {
    quantity: number;
    variant?: {
      manage_inventory?: boolean;
      allow_backorder?: boolean;
      inventory_items?: {
        inventory_item_id: string;
        required_quantity: number;
        inventory?: {
          location_levels?: {
            stocked_quantity: number;
            reserved_quantity: number;
            stock_locations?: { sales_channels?: { id: string }[] }[];
          }[];
        };
      }[];
    };
  }[];
};

/**
 * Medusa creates the order before it reserves stock. Reject a short cart here, while there is no order to undo.
 * shortcut: compares with the total across the channel's locations; with several locations, Medusa's own reservation may still reject.
 */
function assertCartInStock(cart: StockCheckCart) {
  const remaining = new Map<string, number>();
  for (const { quantity, variant } of cart.items ?? []) {
    if (!variant?.manage_inventory || variant.allow_backorder) continue;
    for (const { inventory_item_id: id, required_quantity, inventory } of variant.inventory_items ?? []) {
      const available = remaining.get(id) ?? (inventory?.location_levels ?? [])
        .filter((level) => level.stock_locations?.some((location) =>
          location.sales_channels?.some((channel) => channel.id === cart.sales_channel_id)))
        .reduce((sum, level) => sum + Number(level.stocked_quantity) - Number(level.reserved_quantity), 0);
      const left = available - Number(quantity) * Number(required_quantity);
      // Same wording as Medusa's reservation error, which reviewed-completion turns into the product's name.
      if (left < 0) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, `Not enough stock available for item ${id}`);
      remaining.set(id, left);
    }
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
  assertCartInStock(cart);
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
