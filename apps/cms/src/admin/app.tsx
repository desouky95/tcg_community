import type { StrapiApp } from "@strapi/strapi/admin";
import Prism from "prismjs";

if (typeof window !== "undefined") {
  (window as any).Prism = Prism;
}
export default {
  config: {},
  register(app: StrapiApp) {
    app.customFields.register({
      name: "medusa-collection",
      type: "string",
      intlLabel: {
        id: "medusa-collection.label",
        defaultMessage: "Medusa collection",
      },
      intlDescription: {
        id: "medusa-collection.description",
        defaultMessage: "Choose a collection from the store.",
      },
      components: {
        Input: async () => import("./components/MedusaCollectionInput"),
      },
    });
    app.customFields.register({
      name: "medusa-category",
      type: "string",
      intlLabel: { id: "medusa-category.label", defaultMessage: "Medusa category" },
      intlDescription: { id: "medusa-category.description", defaultMessage: "Choose a category from the store." },
      components: {
        Input: async () => import("./components/MedusaCategoryInput"),
      },
    });
    app.customFields.register({
      name: "medusa-attribute-filters",
      type: "json",
      intlLabel: { id: "medusa-attribute-filters.label", defaultMessage: "Product attribute filters" },
      intlDescription: {
        id: "medusa-attribute-filters.description",
        defaultMessage: "Optional. Narrows a path, category or collection link to these Medusa attribute values.",
      },
      components: {
        Input: async () => import("./components/MedusaAttributeFiltersInput"),
      },
    });
  },
};
