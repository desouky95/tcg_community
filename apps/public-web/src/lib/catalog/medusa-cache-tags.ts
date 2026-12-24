/** Cache tags for "use cache" reads from Medusa, expired by `POST /api/revalidate/medusa`. */
export const medusaTag = {
  products: "medusa:products",
  categories: "medusa:categories",
  regions: "medusa:regions",
} as const;

// Listings, cards and product pages carry category names and regional prices, so those changes reach products too.
const rules: [RegExp, string[]][] = [
  [/^product-(category|collection)\./, [medusaTag.categories, medusaTag.products]],
  [/^region\./, [medusaTag.regions, medusaTag.products]],
  [/^(product|product-variant|product-option|product-type|product-tag|product-attributes|price-list|inventory-item|inventory-level)\./, [medusaTag.products]],
];

/** Tags a Medusa event makes stale; empty for events the storefront does not cache. */
export const tagsForEvent = (event: string) => rules.find(([pattern]) => pattern.test(event))?.[1] ?? [];
