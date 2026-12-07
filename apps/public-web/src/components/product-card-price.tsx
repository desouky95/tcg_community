import type { HttpTypes } from "@medusajs/types";
import { lowestProductPrice, productCardPrice } from "../lib/catalog/homepage-product-queries";
import { money, SalePrice, type PromotionBadge } from "./sale-price";

/** Card price: struck-through original when a sale price list applies, and the first promoted variant's label. */
export function productCardPriceView(product: HttpTypes.StoreProduct, badges: Record<string, PromotionBadge>) {
  const price = productCardPrice(product);
  if (!price) return undefined;
  const lowest = lowestProductPrice(product)!;
  const was = (lowest.original_amount ?? 0) > lowest.calculated_amount! ? money(lowest.original_amount!, lowest.currency_code!) : null;
  const badge = product.variants?.map((v) => badges[v.id]).find(Boolean);
  return was || badge ? <SalePrice price={price} was={was} badge={badge} /> : price;
}
