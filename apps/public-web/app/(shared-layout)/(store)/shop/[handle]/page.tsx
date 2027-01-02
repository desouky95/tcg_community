import Link from "next/link";
import { Badge } from "@tcg/ui-web/components/primitives/status-badge";
import { Breadcrumbs } from "@tcg/ui-web/components/patterns/breadcrumbs";
import { notFound } from "next/navigation";
import { CommerceCustomerLink } from "../commerce-customer-link";
import { ProductGallery } from "./_components/product-gallery";
import { PurchasePanel } from "./_components/purchase-panel";
import { ProductFacts, TraitBadges } from "./_components/product-facts";
import { PreviewBanner } from "./_components/preview-banner";
import { ProductReviews } from "./_components/product-reviews";
import { RelatedProducts } from "./_components/related-products";
import { getPromotionBadges } from "#lib/catalog/promotion-badges.server";
import { MissingListCardSelector } from "../../../../../src/components/missing-list-card-selector";
import { PAGE_SIZE } from "../../../../../src/components/missing-list/page-size";
import { TrackRecentlyViewed } from "../../../../../src/components/sections/recently-viewed";
import { getProductDetail as fetchProductDetail } from "#lib/catalog/product-detail.server";
import { getPreviewProductDetail } from "#lib/catalog/product-preview.server";
import { fetchMissingListCards } from "#lib/catalog/missing-list-cards.server";
import { productJsonLd } from "#lib/catalog/product-json-ld";
import { categoryTrail, listFilterOptions } from "#lib/catalog/shop-data.server";
import type { Metadata } from "next";
import { cache, Suspense } from "react";

// Shared by generateMetadata and the page so the product loads once per request.
// Products the store API hides (drafts) fall back to an admin draft-mode preview.
const getProductDetail = cache(async (identifier: string) => {
  const result = await fetchProductDetail(identifier);
  return result.kind === "not-found" ? ((await getPreviewProductDetail(identifier)) ?? result) : result;
});

// Open Graph tags give shared links a title, summary and product image on Facebook, X and WhatsApp.
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const result = await getProductDetail((await params).handle);
  // A failed load renders a thin "unavailable" page with status 200; keep it out of the index.
  if (result.kind === "unavailable") return { robots: { index: false, follow: true } };
  if (result.kind !== "ready") return {};
  const { product } = result;
  const title = product.title;
  const category = product.categories?.[0]?.name;
  // One line, cut at a word near 160 characters, so search snippets stay readable.
  const text = product.description?.replace(/\s+/g, " ").trim();
  const description = !text
    ? `Buy ${title}${category ? ` (${category})` : ""} at Next Pull, an Egypt-first home for collectors.`
    : text.length <= 160 ? text : `${text.slice(0, 157).replace(/\s+\S*$/, "")}…`;
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const url = origin ? new URL(`/shop/${product.handle}`, origin).toString() : undefined;
  // Google shows about 60 characters; the buying cue is dropped when it would push the name past that.
  const fullTitle = `${title} – Buy in Egypt | Next Pull`;
  return {
    title: `${"preview" in result ? "[Preview] " : ""}${fullTitle.length <= 60 ? fullTitle : `${title} | Next Pull`}`,
    ...("preview" in result && { robots: { index: false, follow: false } }),
    description,
    alternates: url ? { canonical: url } : undefined,
    // Images come from the sibling opengraph-image.tsx (a 1200×630 card per product).
    openGraph: { type: "website", siteName: "Next Pull", title, description, url },
    twitter: { card: "summary_large_image", title, description },
  };
}

type Product = Extract<Awaited<ReturnType<typeof getProductDetail>>, { kind: "ready" }>["product"];

/** Crumbs between Shop and the product: the listing it was opened from (?collection= or ?category=), else its deepest category. */
async function listingTrail(product: Product, fromCategory?: string, fromCollection?: string) {
  const { categories, collections } = await listFilterOptions().catch(() => ({ categories: [], collections: [] }));
  const collection = collections.find((option) => option.handle === fromCollection && option.id === product.collection_id);
  if (collection) return [{ label: collection.name, href: `/collections/${collection.handle}` }];
  const within = categories.find((option) => option.handle === fromCategory)?.ids ?? [];
  const owned = categories.filter((option) => product.categories?.some((category) => category.id === option.id));
  const preferred = owned.filter((option) => within.includes(option.id));
  const deepest = (preferred.length ? preferred : owned).sort((a, b) => b.depth - a.depth)[0];
  return deepest ? categoryTrail(categories, deepest.id) : [];
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ cart?: string; category?: string; collection?: string }>;
}) {
  const { handle } = await params;
  const { cart, category: fromCategory, collection: fromCollection } = await searchParams;
  const result = await getProductDetail(handle);
  if (result.kind === "not-found") notFound();
  if (result.kind === "unavailable") return <ProductUnavailable />;
  const { product, regionId } = result;
  const preview = "preview" in result;
  const badges = await getPromotionBadges();
  const isMissingList = product.metadata?.type === "missing_list" && product.type?.value !== "Coming Soon";
  const description = product.description?.trim();
  const images = [
    ...new Set(
      [
        product.thumbnail,
        ...(product.images ?? []).map((image) => image.url),
      ].filter((image): image is string => !!image),
    ),
  ];
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const jsonLd = origin && productJsonLd(product, images, origin);
  return (
    <section className="mx-auto max-w-360 px-gutter pb-24 pt-10 text-brand-ink sm:pt-14">
      {jsonLd && (
        <script
          type="application/ld+json"
          // Escape "<" so product text cannot close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}
      <CommerceCustomerLink />
      {!preview && <TrackRecentlyViewed productId={product.id} />}
      {preview && <PreviewBanner status={product.status} />}
      <Breadcrumbs
        className="mb-5"
        Link={Link}
        origin={process.env.NEXT_PUBLIC_STOREFRONT_URL}
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          ...(await listingTrail(product, fromCategory, fromCollection)),
          { label: product.title },
        ]}
      />
      {isMissingList && product.type?.value === "Pre-order" && (
        <Badge tone="warning" className="mb-4">Pre-order — ships when available</Badge>
      )}
      {isMissingList ? (
        <MissingListCardSelector
          productId={product.id}
          title={product.title}
          cover={images[0]}
          description={description}
          preview={preview}
          // Not awaited: the page shows at once and the cards stream in. On failure the grid loads them itself.
          firstPage={fetchMissingListCards(product.id, new URLSearchParams({ page: "1", limit: String(PAGE_SIZE) })).catch(() => null)}
        />
      ) : (
        <StandardProduct
          product={product}
          images={images}
          regionId={regionId}
          preview={preview}
          badges={badges}
          cart={cart}
          description={description}
        />
      )}
      {!preview && (
        <Suspense fallback={null}>
          <ProductReviews productId={product.id} handle={product.handle} />
        </Suspense>
      )}
      {/* Search scopes to published products, so a draft preview has no related row. */}
      {!preview && (
        <Suspense fallback={null}>
          <RelatedProducts productId={product.id} />
        </Suspense>
      )}
    </section>
  );
}

function ProductUnavailable() {
  return (
    <section className="mx-auto max-w-360 px-gutter py-section">
      <h1 className="font-display text-3xl font-semibold">
        Product unavailable
      </h1>
      <p className="mt-4">
        We couldn’t load this product. Please try again later.
      </p>
      <Link
        href="/shop"
        className="focus-ring mt-5 inline-block underline underline-offset-4"
      >
        Browse the shop
      </Link>
    </section>
  );
}

type ReadyProduct = Extract<Awaited<ReturnType<typeof getProductDetail>>, { kind: "ready" }>;

function StandardProduct({
  product,
  images,
  regionId,
  preview,
  badges,
  cart,
  description,
}: Pick<ReadyProduct, "product" | "regionId"> & {
  images: string[];
  preview: boolean;
  badges: Awaited<ReturnType<typeof getPromotionBadges>>;
  cart?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-8 md:gap-10 lg:flex-row lg:gap-14 xl:gap-20">
      <ProductGallery title={product.title} images={images} />
      <div className="min-w-0 w-full max-w-xl lg:flex-1">
        <h1 className="font-display text-[clamp(2rem,3vw,3rem)] font-semibold leading-[1.08] tracking-tight wrap-anywhere">
          {product.title}
        </h1>
        <TraitBadges product={product} />
        <PurchasePanel
          productId={product.id}
          productType={product.type?.value}
          variants={product.variants ?? []}
          regionId={regionId}
          preview={preview}
          badges={Object.fromEntries((product.variants ?? []).flatMap((v) => badges[v.id] ? [[v.id, badges[v.id]]] : []))}
        />
        {cart === "added" && (
          <p role="status" className="mt-5 font-semibold">
            Added to your cart.
          </p>
        )}
        {cart === "error" && (
          <p role="alert" className="mt-5 font-semibold">
            We couldn’t add this item. Please check availability and try
            again.
          </p>
        )}
        <ProductFacts product={product} />
        {description && (
          <section
            aria-labelledby="product-description"
            className="mt-10 border-t border-wax-line pt-7"
          >
            <h3
              id="product-description"
              className="font-display text-lg font-semibold"
            >
              Description
            </h3>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-brand-ink-muted wrap-anywhere">
              {description}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
