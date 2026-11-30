import { factories } from "@strapi/strapi";

export default factories.createCoreController(
  "api::listing-banner.listing-banner",
  () => ({
    async find(ctx) {
      ctx.query = { ...ctx.query, status: "published" };
      return super.find(ctx);
    },
  }),
);
