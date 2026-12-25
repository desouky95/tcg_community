import "server-only";
import type { HttpTypes } from "@medusajs/types";
import type { SharedItemSource } from "@tcg/strapi-client";
import { cacheLife, cacheTag } from "next/cache";
import { medusaTag } from "#lib/catalog/medusa-cache-tags";
import {
  getHomepageProducts,
  getLatestProducts,
  getProductsByCategory,
  getProductsByCollection,
} from "../catalog/homepage-product-data";
import { lowestProductPrice } from "../catalog/homepage-product-queries";
import { missingLast, SALE_DEAL, stockStatus } from "../catalog/collection-queries";
import { getPromotionBadges } from "../catalog/promotion-badges.server";
import { listDealFilters, listDiscovery, listFilterOptions, listProductResults } from "../catalog/shop-data.server";
import { getListingBanner } from "../catalog/listing-banner.server";
import { getPublishedBlogPosts } from "../cms/editorial.server";
import { blogPath } from "../cms/blog-path";
import { getStrapiURL } from "../cms/homepage.server";

export type Locale = "en" | "ar";
/** Where a section renders; `context` sources read from it. The homepage has none. */
export type PageContext =
  | { kind: "home" }
  | { kind: "category"; id: string }
  | { kind: "collection"; id: string }
  | { kind: "product"; id: string; collectionId?: string };

export type Card = { key: string; title: string; subtitle?: string; image?: string; href: string; badge?: string };

type Source = Pick<
  SharedItemSource,
  "kind" | "mode" | "collection" | "categoryId" | "productKind" | "stock" | "productType" | "filters" | "offer" | "maxPrice" | "parentCategoryId" | "fromPage" | "sort" | "limit"
> & {
  products?: { medusaId?: string | null }[] | null;
  blogs?: { slug?: string | null; titleEn?: string | null; titleAr?: string | null; excerptEn?: string | null; excerptAr?: string | null; cover?: { url?: string | null } | null }[] | null;
};

type SourceResult =
  | { kind: "products"; products: HttpTypes.StoreProduct[] }
  | { kind: "cards"; cards: Card[] }
  /** Filled in the browser from the shopper's own history. */
  | { kind: "recently_viewed"; limit: number }
  | { kind: "empty" };

const EMPTY = { kind: "empty" } as const;
// "upcoming" is both: the drops section shows pre-orders and coming-soon products together.
const PRODUCT_TYPES = { pre_order: ["Pre-order"], coming_soon: ["Coming Soon"], upcoming: ["Pre-order", "Coming Soon"] } as const;

async function selectedProducts(ids: string[]) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  cacheTag(medusaTag.products);
  return getHomepageProducts(ids);
}

type Product = HttpTypes.StoreProduct;
const isMissingList = (product: Product) => product.metadata?.type === "missing_list";
const priceOf = (product: Product) => lowestProductPrice(product)?.calculated_amount;

/** One check per filter; a product shows only when every check passes. */
const CHECKS: ((product: Product, source: Source) => boolean)[] = [
  (product, { productKind }) => !productKind || productKind === "any" || (productKind === "missing_list") === isMissingList(product),
  (product, { stock }) => !stock || stock === "any" || (stock === "sold_out") === (stockStatus(product) === "out-of-stock"),
  (product, { productType }) => !productType || productType === "any" || (PRODUCT_TYPES[productType] as readonly string[]).includes(product.type?.value ?? ""),
  (product, { maxPrice }) => maxPrice == null || (priceOf(product) ?? Infinity) <= maxPrice,
];

const SORTS: Partial<Record<NonNullable<Source["sort"]>, (a: Product, b: Product) => number>> = {
  price_asc: (a, b) => missingLast(priceOf(a), priceOf(b), true),
  price_desc: (a, b) => missingLast(priceOf(a), priceOf(b), false),
};

/** Which collection or category a non-manual product source reads; null when it has none here. */
function scopeOf(source: Source, page: PageContext): { collection?: string | null; category?: string | null } | null {
  if (source.mode === "collection") return { collection: source.collection };
  if (source.mode === "category") return { category: source.categoryId };
  if (source.mode !== "context") return null;
  if (page.kind === "category") return { category: page.id };
  if (page.kind === "collection") return { collection: page.id };
  return page.kind === "product" ? { collection: page.collectionId } : null;
}

/** A category and every enabled category below it: products usually sit in the leaves (e.g. "Football Cards Tins"). */
async function withSubcategories(id: string) {
  const { categories } = await listFilterOptions();
  return categories.find((option) => option.id === id)?.ids ?? [id];
}

/** The source's attribute filters. `offers` adds every deal, unless the editor already picked deals. */
async function attributesOf({ filters, offer }: Source): Promise<string[]> {
  const attr = Array.isArray(filters)
    ? filters.filter((item): item is string => typeof item === "string" && item.indexOf(":") > 0)
    : [];
  if (offer !== "offers" || attr.some((item) => item.startsWith("deal:"))) return attr;
  return [...attr, ...new Set([SALE_DEAL, ...(await listDealFilters().catch(() => []))])];
}

/** Every matching product in the store or scope, available ones first, then newest. */
async function searchAll(attr: string[], scope: { category_id?: string[]; collection_id?: string[] } = {}) {
  const { products } = await listProductResults(
    { sort: "newest", min: "", max: "", availability: "", category: [], collection: [], attr, page: Number.MAX_SAFE_INTEGER },
    scope,
  );
  return products;
}

/** Keeps products with a live advertised promotion on any variant, or one that needs a code. */
async function withPromotion(products: Product[], offer: Source["offer"]) {
  if (offer !== "promotion" && offer !== "promo_code") return products;
  const badges = await getPromotionBadges();
  return products.filter(({ variants }) =>
    variants?.some(({ id }) => (offer === "promo_code" ? badges[id]?.hasCode : badges[id])),
  );
}

/** Hand-picked products, narrowed by the source's attribute filters. */
async function pickedProducts(source: Source) {
  const ids = (source.products ?? []).flatMap((p) => (p.medusaId?.trim() ? [p.medusaId.trim()] : []));
  if (!ids.length) return [];
  const [picked, attr] = await Promise.all([selectedProducts(ids), attributesOf(source)]);
  if (!attr.length) return picked;
  const matching = new Set((await searchAll(attr)).map(({ id }) => id));
  return picked.filter(({ id }) => matching.has(id));
}

/** The source's collection or category as a Store API filter: empty for the whole store, null when it has none here. */
async function storeScope(source: Source, page: PageContext): Promise<{ category_id?: string[]; collection_id?: string[] } | null> {
  if (source.mode === "all") return {};
  const scope = scopeOf(source, page);
  const collection = scope?.collection?.trim();
  if (collection) return { collection_id: [collection] };
  const category = scope?.category?.trim();
  return category ? { category_id: await withSubcategories(category) } : null;
}

async function fetchProducts(source: Source, page: PageContext, limit: number): Promise<Product[]> {
  if ((source.mode ?? "manual") === "manual") return pickedProducts(source);
  const scope = await storeScope(source, page);
  if (!scope) return [];
  const attr = await attributesOf(source);
  // Offers and filters can match few products, so look past the newest ones.
  if (attr.length || (source.offer ?? "any") !== "any") return searchAll(attr, scope);
  // Filters run after the fetch, so read more than needed (max 48) and trim.
  const fetchLimit = Math.min(48, limit * 3);
  if (scope.collection_id) return getProductsByCollection(scope.collection_id[0], fetchLimit);
  if (scope.category_id) return getProductsByCategory(scope.category_id, fetchLimit);
  return getLatestProducts(fetchLimit);
}

async function products(source: Source, page: PageContext, limit: number): Promise<SourceResult> {
  if (source.mode === "recently_viewed") return { kind: "recently_viewed", limit };
  // shortcut: `related`, `best_selling` and `most_wanted` need phase 2/3 data; hide the section until then.
  if (source.mode === "related" || source.sort === "best_selling" || source.sort === "most_wanted") return EMPTY;
  const sort = source.sort ? SORTS[source.sort] : undefined;
  const found = await withPromotion(await fetchProducts(source, page, limit), source.offer);
  const kept = found.filter((product) => CHECKS.every((check) => check(product, source)));
  const list = (sort ? [...kept].sort(sort) : kept).slice(0, limit);
  return list.length ? { kind: "products", products: list } : EMPTY;
}

function translated(metadata: Record<string, unknown> | null | undefined, locale: Locale) {
  const value = locale === "ar" ? (metadata?.name_ar ?? metadata?.title_ar) : undefined;
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function metadataImage(metadata: Record<string, unknown> | null | undefined) {
  const image = metadata?.image;
  return typeof image === "string" && URL.canParse(image) ? image : undefined;
}

/** True when the collection sells a missing list; the album tile then carries the tag. */
async function hasMissingList(collectionId: string) {
  // shortcut: one cached product read per collection tile (max 48); a collection flag in Medusa would make it free.
  const products = await getProductsByCollection(collectionId, 48).catch(() => []);
  return products.some(isMissingList);
}

async function discoveryCards(source: Source, page: PageContext, locale: Locale, limit: number): Promise<SourceResult> {
  const { categories, collections } = await listDiscovery();
  if (source.kind === "collections") {
    const items = collections.filter((c) => c.handle && !c.metadata?.disabled).slice(0, limit);
    const cards = await Promise.all(items.map(async (c): Promise<Card> => {
      const description = typeof c.metadata?.description === "string" ? c.metadata.description.trim() : "";
      return {
        key: c.id,
        title: translated(c.metadata, locale) ?? c.title,
        subtitle: description || undefined,
        badge: (await hasMissingList(c.id)) ? (locale === "ar" ? "قائمة ناقص" : "Missing list") : undefined,
        image: metadataImage(c.metadata) ?? (await getListingBanner("collection", c.id)),
        href: `/collections/${encodeURIComponent(c.handle!)}`,
      };
    }));
    return cards.length ? { kind: "cards", cards } : EMPTY;
  }
  const parent = source.fromPage ? (page.kind === "category" ? page.id : undefined) : source.parentCategoryId?.trim() || null;
  if (parent === undefined) return EMPTY;
  const items = categories
    .filter((c) => c.handle && !c.metadata?.disabled && (c.parent_category_id ?? null) === parent)
    .slice(0, limit);
  const cards = await Promise.all(items.map(async (c): Promise<Card> => ({
    key: c.id,
    title: translated(c.metadata, locale) ?? c.name,
    subtitle: c.description || undefined,
    image: metadataImage(c.metadata) ?? (await getListingBanner("category", c.id)),
    href: `/categories/${encodeURIComponent(c.handle!)}`,
  })));
  return cards.length ? { kind: "cards", cards } : EMPTY;
}

async function blogCards(source: Source, locale: Locale, limit: number): Promise<SourceResult> {
  const ar = locale === "ar";
  const picked = (source.blogs ?? []).filter((b) => b.slug?.trim());
  const posts = picked.length ? picked : (await getPublishedBlogPosts()).slice(0, limit);
  const cards = posts.slice(0, limit).map((post): Card => ({
    key: post.slug!,
    title: ((ar ? post.titleAr : post.titleEn) || post.titleEn || "").trim(),
    subtitle: ((ar ? post.excerptAr : post.excerptEn) || post.excerptEn || undefined)?.trim(),
    image: post.cover?.url ? getStrapiURL(post.cover.url) : undefined,
    href: blogPath(post.slug!, locale),
  })).filter((card) => card.title);
  return cards.length ? { kind: "cards", cards } : EMPTY;
}

/**
 * Resolves a section's item source for one page. Throws only on unexpected errors;
 * callers render nothing for `empty` and for a thrown error.
 */
export async function resolveItemSource(source: Source | null | undefined, page: PageContext, locale: Locale): Promise<SourceResult> {
  if (!source || source.kind === "manual") return EMPTY;
  const limit = Math.min(48, Math.max(1, source.limit ?? 8));
  if (source.kind === "products") return products(source, page, limit);
  if (source.kind === "blogs") return blogCards(source, locale, limit);
  return discoveryCards(source, page, locale, limit);
}
