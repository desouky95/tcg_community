import reviewModule, { REVIEW_MODULE } from "@alphabite/medusa-reviews/modules/review";
import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

export type ReviewEligibility = "eligible" | "pending" | "reviewed" | "not_purchased";

export const reviewService = (container: MedusaContainer) => container.resolve<InstanceType<typeof reviewModule.service>>(REVIEW_MODULE);

/** One open review per customer and product, and only after an order that was not cancelled. A rejected review can be replaced. */
export async function reviewEligibility(container: MedusaContainer, customerId: string, productId: string): Promise<ReviewEligibility> {
  const reviews = await reviewService(container).listReviews({
    customer_id: customerId,
    product_id: productId,
    status: ["pending", "approved"],
  });
  if (reviews.some(({ status }) => status === "approved")) return "reviewed";
  if (reviews.length) return "pending";

  const { data: orders } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "order",
    fields: ["status", "items.product_id"],
    filters: { customer_id: customerId, is_draft_order: false },
  });
  const bought = orders.some((order) => order.status !== "canceled" && order.items?.some((item) => item?.product_id === productId));
  return bought ? "eligible" : "not_purchased";
}
