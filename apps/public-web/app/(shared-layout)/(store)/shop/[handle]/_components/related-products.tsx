import { ProductRow } from "../../../../../../src/components/homepage-product-section";
import { getRelatedProducts } from "#lib/catalog/related-products.server";

const HEADING = "You may also like";

export async function RelatedProducts({ productId }: { productId: string }) {
  // Related products are extra: a search failure hides the row, never the product.
  const products = await getRelatedProducts(productId).catch(() => []);
  if (!products.length) return null;
  return (
    <section aria-labelledby="related-products" className="mt-20 border-t border-wax-line pt-10">
      <h2
        id="related-products"
        className="mb-8 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.1] tracking-tight"
      >
        {HEADING}
      </h2>
      <ProductRow label={HEADING} products={products} />
    </section>
  );
}
