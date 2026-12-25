import type { HttpTypes } from "@medusajs/types";
import { lowestProductPrice } from "./homepage-product-queries";

export type CollectionFilters = {
  q?: string;
  sort: string;
  min: string;
  max: string;
  availability: string;
  page: number;
  /** Selected category and collection handles. */
  category: string[];
  collection: string[];
  /** Selected product attributes as `"<handle>:<value>"`, the search index format. */
  attr: string[];
};
export const PAGE_SIZE = 24;
export const PRODUCT_QUERY_LIMIT = 100;
export function parseCollectionFilters(
  query: Record<string, string | string[] | undefined>,
): CollectionFilters {
  const value = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : "";
  const numeric = (key: string) => {
    const raw = value(key).trim();
    return raw && Number.isFinite(Number(raw)) && Number(raw) >= 0 ? raw : "";
  };
  const list = (key: string) => [
    ...new Set([query[key]].flat().filter((item): item is string => !!item)),
  ];
  const page = Number(value("page"));
  const sort = value("sort");
  const availability = value("availability");
  const q = value("q").trim().slice(0, PRODUCT_QUERY_LIMIT);
  return {
    ...(q ? { q } : {}),
    category: list("category"),
    collection: list("collection"),
    attr: list("attr")
      .filter((item) => item.indexOf(":") > 0 && item.length <= 200)
      .slice(0, 30),
    sort: ["-season", "season", "newest", "oldest", "title", "-title", "price", "-price"].includes(sort)
      ? sort
      : q ? "relevance" : "-season",
    min: numeric("min"),
    max: numeric("max"),
    availability: ["in-stock", "out-of-stock"].includes(availability)
      ? availability
      : "",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}
export function filterQuery(filters: CollectionFilters) {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  for (const handle of filters.category) query.append("category", handle);
  for (const handle of filters.collection) query.append("collection", handle);
  for (const item of filters.attr) query.append("attr", item);
  if (filters.sort !== "relevance" && (filters.q || filters.sort !== "-season")) {
    query.set("sort", filters.sort);
  }
  if (filters.min) query.set("min", filters.min);
  if (filters.max) query.set("max", filters.max);
  if (filters.availability) query.set("availability", filters.availability);
  if (filters.page > 1) query.set("page", String(filters.page));
  return `?${query}`;
}
export function activeCount(filters: CollectionFilters) {
  return (
    filters.category.length +
    filters.collection.length +
    filters.attr.length +
    Number(Boolean(filters.min || filters.max)) +
    Number(Boolean(filters.availability))
  );
}
/** What every "Clear all" does: drops the filters, keeps the search and sort. */
export function withoutFilters(filters: CollectionFilters): CollectionFilters {
  return { ...filters, category: [], collection: [], attr: [], min: "", max: "", availability: "", page: 1 };
}
/** Matches products tagged Sale in Medusa and every product a sale price list discounts. */
export const SALE_DEAL = "deal:Sale";
/** Values of one attribute widen results; different attributes narrow them. */
export function attributeFilter(attr: string[], skipHandle?: string, saleIds: string[] = []) {
  const groups = Map.groupBy(attr, (item) => item.slice(0, item.indexOf(":")));
  groups.delete(skipHandle ?? "");
  return [...groups.values()].map((values) => {
    const tagged = { attributes: { $overlaps: values } };
    return values.includes(SALE_DEAL) && saleIds.length
      ? { $or: [tagged, { id: { $in: saleIds } }] }
      : tagged;
  });
}
export function stockStatus(
  product: HttpTypes.StoreProduct,
): "in-stock" | "out-of-stock" | undefined {
  const variants = product.variants ?? [];
  if (!variants.length) return undefined;
  if (
    variants.some(
      (v) =>
        v.manage_inventory === false ||
        v.allow_backorder === true ||
        (typeof v.inventory_quantity === "number" && v.inventory_quantity > 0),
    )
  )
    return "in-stock";
  if (
    variants.every(
      (v) =>
        v.manage_inventory === true &&
        v.allow_backorder === false &&
        typeof v.inventory_quantity === "number",
    )
  )
    return "out-of-stock";
  return undefined;
}
/**
 * The variant a listing card can add straight to the cart, with its quantity cap.
 * Only single-variant, priced, purchasable products qualify; missing lists and Coming Soon never do.
 */
export function quickAddVariant(product: HttpTypes.StoreProduct) {
  const [variant, ...rest] = product.variants ?? [];
  if (
    !variant ||
    rest.length ||
    product.metadata?.type === "missing_list" ||
    product.type?.value === "Coming Soon" ||
    variant.calculated_price?.calculated_amount == null
  )
    return undefined;
  const tracked = variant.manage_inventory !== false && !variant.allow_backorder;
  const max = tracked
    ? Math.min(99, typeof variant.inventory_quantity === "number" ? variant.inventory_quantity : 0)
    : 99;
  return max > 0 ? { productId: product.id, variantId: variant.id, max } : undefined;
}
/** Coming Soon, Pre-order and sold-out products; unknown stock counts as available. */
function listsLast(product: HttpTypes.StoreProduct) {
  const type = product.type?.value;
  return type === "Coming Soon" || type === "Pre-order" || stockStatus(product) === "out-of-stock";
}
/** Orders numbers either way; products without one always come last. */
export function missingLast(x: number | null | undefined, y: number | null | undefined, ascending: boolean) {
  if (x == null || y == null) return Number(x == null) - Number(y == null);
  return ascending ? x - y : y - x;
}
export function filterCollectionProducts(
  products: HttpTypes.StoreProduct[],
  filters: CollectionFilters,
  /** Season start year by product ID; products without one sort last, newest first. */
  seasons: Record<string, number> = {},
) {
  const filtered = products.filter((product) => {
    const price = lowestProductPrice(product)?.calculated_amount;
    if (filters.min && (price == null || price < Number(filters.min)))
      return false;
    if (filters.max && (price == null || price > Number(filters.max)))
      return false;
    return (
      !filters.availability || stockStatus(product) === filters.availability
    );
  });
  return filtered.sort((a, b) => {
    const availableFirst = Number(listsLast(a)) - Number(listsLast(b));
    if (availableFirst) return availableFirst;
    // Search hits already arrive by relevance, and sort() is stable.
    if (filters.sort === "relevance") return 0;
    if (filters.sort === "price" || filters.sort === "-price") {
      return missingLast(
        lowestProductPrice(a)?.calculated_amount,
        lowestProductPrice(b)?.calculated_amount,
        filters.sort === "price",
      );
    }
    if (filters.sort === "season" || filters.sort === "-season") {
      const order = missingLast(seasons[a.id], seasons[b.id], filters.sort === "season");
      if (order) return order;
    }
    if (filters.sort === "title" || filters.sort === "-title")
      return (
        a.title.localeCompare(b.title) * (filters.sort === "title" ? 1 : -1)
      );
    return (
      (new Date(a.created_at ?? 0).getTime() -
        new Date(b.created_at ?? 0).getTime()) *
      (filters.sort === "oldest" ? 1 : -1)
    );
  });
}
