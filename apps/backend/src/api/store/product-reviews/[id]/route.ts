import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { reviewEligibility, reviewService } from "../../../../lib/product-reviews";
import { createProductReviewWorkflow } from "../../../../workflows/create-product-review";
import type { PostProductReviewType } from "../validators";

// shortcut: newest 50 only; paginate when a product passes that.
const LIMIT = 50;

/** Approved reviews and their rating summary. `viewer` tells a signed-in customer whether they can add one. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const product_id = req.params.id;
  const customerId = req.auth_context?.actor_id;
  const [{ data }, { average, total_count }, viewer] = await Promise.all([
    req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
      entity: "review",
      fields: ["id", "rating", "title", "content", "created_at", "customer.first_name"],
      filters: { product_id, status: "approved" },
      pagination: { take: LIMIT, order: { created_at: "DESC" } },
    }),
    reviewService(req.scope).getRatingAggregate(product_id),
    customerId ? reviewEligibility(req.scope, customerId, product_id) : null,
  ]);
  res.json({
    average,
    count: total_count,
    viewer,
    // First name only: reviews are public.
    reviews: data.map(({ id, rating, title, content, created_at, customer }) => ({
      id, rating, title, content, created_at, author: customer?.first_name ?? null,
    })),
  });
}

export async function POST(req: AuthenticatedMedusaRequest<PostProductReviewType>, res: MedusaResponse) {
  const { result } = await createProductReviewWorkflow(req.scope).run({
    input: { ...req.validatedBody, product_id: req.params.id, customer_id: req.auth_context.actor_id },
  });
  res.status(201).json(result);
}
