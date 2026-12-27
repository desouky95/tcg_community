type CompletedOrder = {
  total?: unknown;
  payment_collections?: ({ payments?: unknown[] | null } | null)[] | null;
};

/** Checkout authorizes payment last. An unpaid order is still completing, or was rejected and Medusa failed to undo it. */
export function isOrderPlaced(order: CompletedOrder) {
  return Number(order.total) <= 0 || !!order.payment_collections?.some((collection) => collection?.payments?.length);
}
