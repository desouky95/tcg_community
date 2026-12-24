import { factories } from "@strapi/strapi";

// Create only: signups are read in the admin, never through the public API.
export default factories.createCoreRouter("api::drop-alert.drop-alert", {
  only: ["create"],
});
