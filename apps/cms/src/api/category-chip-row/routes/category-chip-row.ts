import { factories } from "@strapi/strapi";

export default factories.createCoreRouter("api::category-chip-row.category-chip-row", {
  only: ["find"],
});
