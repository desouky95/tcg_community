import { factories } from "@strapi/strapi";

export default factories.createCoreRouter("api::listing-banner.listing-banner", {
  only: ["find"],
});
