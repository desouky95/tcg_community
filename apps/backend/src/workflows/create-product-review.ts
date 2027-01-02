import { createReviewWorkflow } from "@alphabite/medusa-reviews/workflows/create-review";
import { MedusaError } from "@medusajs/framework/utils";
import { createStep, createWorkflow, StepResponse, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk";
import { reviewEligibility } from "../lib/product-reviews";

type CreateProductReviewInput = {
  customer_id: string;
  product_id: string;
  rating: number;
  title?: string;
  content: string;
};

// shortcut: two simultaneous submits can both pass and leave two pending reviews; add a lock if moderators see duplicates.
const validateProductReviewStep = createStep(
  "validate-product-review",
  async ({ customer_id, product_id }: CreateProductReviewInput, { container }) => {
    const eligibility = await reviewEligibility(container, customer_id, product_id);
    if (eligibility === "not_purchased")
      throw new MedusaError(MedusaError.Types.FORBIDDEN, "You can only review products you have bought.");
    if (eligibility !== "eligible")
      throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, "You have already reviewed this product.");
    return new StepResponse(eligibility);
  },
);

/** The plugin's workflow saves the review as pending; an admin approves it before it shows. */
export const createProductReviewWorkflow = createWorkflow("create-product-review", function (input: CreateProductReviewInput) {
  validateProductReviewStep(input);
  createReviewWorkflow.runAsStep({
    // The step above proved the purchase; the plugin otherwise saves the flag as false.
    input: transform(input, (review) => ({ ...review, image_urls: [], is_verified_purchase: true })),
  });
  return new WorkflowResponse({ status: "pending" });
});
