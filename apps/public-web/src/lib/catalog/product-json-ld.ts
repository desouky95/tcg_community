import type { HttpTypes } from "@medusajs/types";
import { stockStatus } from "./collection-queries";
import { factsJsonLd } from "./product-facts";

type Variant = HttpTypes.StoreProductVariant;

/** Mirrors the purchase panel: untracked or backorderable stock is available, tracked stock needs a positive quantity. */
function variantAvailability(variant: Variant, preorder: boolean) {
  const available = variant.manage_inventory === false || variant.allow_backorder === true ||
    (typeof variant.inventory_quantity === "number" && variant.inventory_quantity > 0);
  if (available) return `https://schema.org/${preorder ? "PreOrder" : "InStock"}`;
  return typeof variant.inventory_quantity === "number" ? "https://schema.org/OutOfStock" : undefined;
}

/** schema.org Product matching the price and stock shown on the page. Undefined without an offer, which Google requires. */
export function productJsonLd(product: HttpTypes.StoreProduct, images: string[], origin: string) {
  const type = product.type?.value;
  const priced = (product.variants ?? []).flatMap((variant) => {
    const price = variant.calculated_price;
    return price?.calculated_amount != null && price.currency_code
      ? [{ variant, amount: price.calculated_amount, currency: price.currency_code.toUpperCase() }]
      : [];
  });
  if (type === "Coming Soon" || !priced.length) return undefined;
  const preorder = type === "Pre-order";
  const url = new URL(`/shop/${product.handle}`, origin).toString();
  const { itemCondition, additionalProperty } = factsJsonLd(product);
  // Missing lists carry one variant per card (hundreds), so they keep a single AggregateOffer.
  const offers = product.metadata?.type === "missing_list"
    ? {
        "@type": "AggregateOffer",
        lowPrice: Math.min(...priced.map(({ amount }) => amount)),
        highPrice: Math.max(...priced.map(({ amount }) => amount)),
        offerCount: priced.length,
        priceCurrency: priced[0].currency,
        availability: stockStatus(product) && `https://schema.org/${stockStatus(product) === "out-of-stock" ? "OutOfStock" : preorder ? "PreOrder" : "InStock"}`,
        url,
      }
    : priced.map(({ variant, amount, currency }) => ({
        "@type": "Offer",
        ...(priced.length > 1 && variant.title && { name: variant.title }),
        sku: variant.sku || undefined,
        price: amount,
        priceCurrency: currency,
        availability: variantAvailability(variant, preorder),
        itemCondition,
        url,
      }));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description?.trim() || undefined,
    image: images.map((image) => new URL(image, origin).toString()),
    sku: priced.length === 1 ? priced[0].variant.sku || undefined : undefined,
    category: product.categories?.[0]?.name,
    additionalProperty,
    url,
    offers,
  };
}
