import type { HttpTypes } from "@medusajs/types";
import Link from "next/link";
import { ShopProductCard } from "../shop-product-card";
import { productCardPriceView } from "../product-card-price";
import { quickAddVariant, stockStatus } from "../../lib/catalog/collection-queries";
import type { MissingListVisual } from "../../lib/catalog/product-card-visuals.server";
import type { PromotionBadge } from "../sale-price";

/** One product card, the same as the editorial product rail. */
export function ProductTile({ product, visuals, badges }: {
  product: HttpTypes.StoreProduct;
  visuals: Record<string, MissingListVisual>;
  badges: Record<string, PromotionBadge>;
}) {
  return (
    <ShopProductCard
      Link={Link}
      href={`/shop/${product.handle}`}
      title={product.title}
      productType={product.type?.value}
      image={product.thumbnail}
      isMissingList={product.metadata?.type === "missing_list"}
      missingListVisuals={visuals[product.id]}
      soldOut={stockStatus(product) === "out-of-stock"}
      imageLoading="lazy"
      price={productCardPriceView(product, badges)}
      wishlistVariantId={product.variants?.[0]?.id}
      quickAdd={quickAddVariant(product)}
    />
  );
}
