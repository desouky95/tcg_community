import type { HttpTypes } from "@medusajs/types";
import { stockStatus } from "./collection-queries";

/** schema.org Product matching the price and stock shown on the page. Undefined without an offer, which Google requires. */
export function productJsonLd(product: HttpTypes.StoreProduct, images: string[], origin: string) {
  const type = product.type?.value;
  const prices = (product.variants ?? []).flatMap(({ calculated_price: price }) =>
    price?.calculated_amount != null && price.currency_code ? [{ amount: price.calculated_amount, currency: price.currency_code }] : [],
  );
  if (type === "Coming Soon" || !prices.length) return undefined;
  const amounts = prices.map(({ amount }) => amount);
  const stock = stockStatus(product);
  const url = new URL(`/shop/${product.handle}`, origin).toString();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description?.trim() || undefined,
    image: images.map((image) => new URL(image, origin).toString()),
    url,
    offers: {
      ...(prices.length === 1
        ? { "@type": "Offer", price: amounts[0] }
        : { "@type": "AggregateOffer", lowPrice: Math.min(...amounts), highPrice: Math.max(...amounts), offerCount: prices.length }),
      priceCurrency: prices[0].currency.toUpperCase(),
      availability: stock && `https://schema.org/${stock === "out-of-stock" ? "OutOfStock" : type === "Pre-order" ? "PreOrder" : "InStock"}`,
      url,
    },
  };
}
