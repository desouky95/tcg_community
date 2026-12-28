import { Badge } from "@tcg/ui-web/components/primitives/status-badge";
import { ProductCard, type ProductCardProps } from "@tcg/ui-web/components/patterns/product-card";
import Link from "next/link";
import { MissingListProductCard } from "./missing-list-product-card";
import { ProductCardActions } from "./product-card-actions";
import type { MissingListVisual } from "../lib/catalog/product-card-visuals.server";
import { cardImage } from "../lib/images";

// shortcut: missing lists use the regular product card for now; set true to bring back the open-pack card.
const PACK_CARDS = false;

type Props = ProductCardProps & {
  productType?: string;
  isMissingList?: boolean;
  missingListVisuals?: MissingListVisual;
  /** Variant the heart saves; omit to hide the wishlist control. */
  wishlistVariantId?: string;
  /** Present only when the card may add straight to the cart. */
  quickAdd?: { productId: string; variantId: string; max: number };
};

export function ShopProductCard({
  productType,
  isMissingList,
  missingListVisuals,
  wishlistVariantId,
  quickAdd,
  Link: LinkComponent = Link,
  ...props
}: Props) {
  const art = cardImage(missingListVisuals?.thumbnail ?? props.image);
  const imageProps = { ...art.imageProps, ...props.imageProps };
  const label = productType === "Coming Soon" || productType === "Pre-order" ? productType : undefined;
  return (
    <div className="group/card @container/card relative h-full">
      {PACK_CARDS && isMissingList ? (
        <MissingListProductCard
          href={props.href}
          title={props.title}
          image={art.image}
          imageProps={imageProps}
          stickers={missingListVisuals?.stickers ?? []}
          price={props.price}
          soldOut={!label && props.soldOut}
          imageLoading={props.imageLoading}
        />
      ) : (
        <ProductCard
          {...props}
          image={art.image}
          imageProps={imageProps}
          soldOut={!label && props.soldOut}
          Link={LinkComponent}
        />
      )}
      <MissingListBadge show={isMissingList} />
      {label && <Badge tone="warning" className="pointer-events-none absolute end-3 top-3 bg-background">{label}</Badge>}
      {(wishlistVariantId || quickAdd) && (
        <ProductCardActions
          title={props.title}
          wishlistVariantId={wishlistVariantId}
          quickAdd={isMissingList ? undefined : quickAdd}
          // Mirrors MissingListProductCard's canOpen.
          packOpener={PACK_CARDS && !!isMissingList && !!art.image && !!missingListVisuals?.stickers.length}
        />
      )}
    </div>
  );
}

/** Marks missing-list products in grids; the pack-card design already shows the stickers instead. */
function MissingListBadge({ show }: { show?: boolean }) {
  if (PACK_CARDS || !show) return null;
  return (
    <span className="pointer-events-none absolute start-3 top-3 z-10 rounded-md bg-primary-500 px-2.5 py-1.5 text-xs font-bold text-white">
      Missing list
    </span>
  );
}
