import Link from "next/link";
import { ShopProductCard } from "../shop-product-card";
import { getHomepageProducts } from "../../lib/catalog/homepage-product-data";
import { productCardPriceView } from "../product-card-price";
import { getPromotionBadges } from "../../lib/catalog/promotion-badges.server";
import { quickAddVariant, stockStatus } from "../../lib/catalog/collection-queries";
import { getMissingListVisuals } from "../../lib/catalog/product-card-visuals.server";

type Props = { heading?: string | null; medusaIds: string[]; locale: "en" | "ar" };

export async function ProductRail({ heading, medusaIds, locale }: Props) {
  const products = await getHomepageProducts(medusaIds).catch(() => null);
  if (products?.length === 0) return null;
  const [visuals, badges] = await Promise.all([
    getMissingListVisuals((products ?? []).filter((p) => p.metadata?.type === "missing_list").map((p) => p.id)),
    getPromotionBadges(),
  ]);
  const label = heading || (locale === "ar" ? "منتجات في هذا المقال" : "Products in this story");

  return (
    <section aria-label={label} className="my-16 border-y border-wax-line py-10 sm:my-20 sm:py-12">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">
          {label}
        </h2>
        <Link href="/shop" className="focus-ring font-semibold underline decoration-secondary-500 decoration-2 underline-offset-4">
          {locale === "ar" ? "تسوق كل المنتجات" : "Shop all products"}
        </Link>
      </div>
      {products === null ? (
        <p className="text-muted-foreground">
          {locale === "ar"
            ? "المنتجات غير متاحة مؤقتًا. حاول مرة أخرى لاحقًا."
            : "Products are temporarily unavailable. Please try again later."}
        </p>
      ) : (
        <ul
          role="list"
          className="-mx-gutter flex snap-x snap-mandatory scroll-px-gutter gap-4 overflow-x-auto px-gutter pb-4 [scrollbar-color:var(--color-wax-line)_transparent] [scrollbar-width:thin] sm:gap-6"
        >
          {products.map((product) => {
            return (
              <li key={product.id} className="w-[min(15rem,62vw)] shrink-0 snap-start">
                <ShopProductCard
                  Link={Link}
                  href={`/shop/${product.id}`}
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
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function ProductRailFallback() {
  return <div aria-busy="true" className="my-16 h-96 animate-pulse rounded-xl bg-muted motion-reduce:animate-none sm:my-20" />;
}
