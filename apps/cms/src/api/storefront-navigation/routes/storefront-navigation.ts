import { factories } from "@strapi/strapi";

export default factories.createCoreRouter(
  "api::storefront-navigation.storefront-navigation",
  {
    only: ["find"],
  },
);
