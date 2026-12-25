import { factories } from "@strapi/strapi";

export default factories.createCoreController(
  "api::category-chip-row.category-chip-row",
  () => ({
    async find(ctx) {
      ctx.query = { ...ctx.query, status: "published" };
      return super.find(ctx);
    },
  }),
);
