import { factories } from "@strapi/strapi";

export default factories.createCoreController(
  "api::storefront-navigation.storefront-navigation",
  () => ({
    async find(ctx) {
      ctx.query = { ...ctx.query, status: "published" };
      return super.find(ctx);
    },
  }),
);
