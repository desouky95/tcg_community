"use server";

import { getHomepageProducts } from "../catalog/homepage-product-data";
import { productCardPrice } from "../catalog/homepage-product-queries";
import { stockStatus } from "../catalog/collection-queries";

export type RecentProduct = {
  id: string;
  handle: string;
  title: string;
  thumbnail?: string;
  productType?: string;
  price?: string;
  soldOut: boolean;
};

/** Public catalog data only; ids come from the shopper's own browser. */
export async function recentlyViewedProducts(ids: unknown): Promise<RecentProduct[]> {
  if (!Array.isArray(ids)) return [];
  const clean = [...new Set(ids.filter((id): id is string => typeof id === "string" && /^prod_[A-Za-z0-9]{1,64}$/.test(id)))].slice(0, 10);
  if (!clean.length) return [];
  const products = await getHomepageProducts(clean).catch(() => []);
  return products.flatMap((p) => (p.handle ? [{
    id: p.id,
    handle: p.handle,
    title: p.title,
    thumbnail: p.thumbnail ?? undefined,
    productType: p.type?.value,
    price: productCardPrice(p),
    soldOut: stockStatus(p) === "out-of-stock",
  }] : []));
}
