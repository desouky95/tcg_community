import { factories } from "@strapi/strapi";
import { validateYupSchema, yup } from "@strapi/utils";

const uid = "api::customer-review.customer-review";

// Strapi skips most field rules on drafts, so they are checked here. Keep in step with the content type.
const validateReview = validateYupSchema(
  yup.object({
    name: yup.string().trim().min(1).max(60).required(),
    rating: yup.number().integer().min(1).max(5).required(),
    text: yup.string().trim().min(2).max(600).required(),
    customerId: yup.string().trim().min(1).max(64).required(),
  }).required().noUnknown(),
  { strict: false },
);

export default factories.createCoreController(uid, ({ strapi }) => ({
  // Always a draft, so nothing a customer sends shows before an editor publishes it.
  async create(ctx) {
    const data = await validateReview((ctx.request.body as { data?: unknown })?.data);
    const existing = await strapi.documents(uid).findFirst({
      status: "draft",
      filters: { customerId: data.customerId },
      fields: ["id"],
    });
    if (existing) return ctx.conflict("This customer already sent a review");
    await strapi.documents(uid).create({ data, status: "draft" });
    ctx.status = 201;
    ctx.body = { data: null };
  },
}));
