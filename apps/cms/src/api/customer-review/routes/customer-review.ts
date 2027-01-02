import { factories } from "@strapi/strapi";

export default factories.createCoreRouter("api::customer-review.customer-review", {
  only: ["find", "create"],
});
