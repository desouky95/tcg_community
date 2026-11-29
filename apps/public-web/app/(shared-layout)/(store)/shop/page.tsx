import { Suspense } from "react";
import { cookies } from "next/headers";
import { parseCollectionFilters } from "../../../../src/lib/catalog/collection-queries";
import { browseDestination, browseTitle } from "../../../../src/lib/catalog/navigation-destinations";
import {
  listDiscovery,
  listProductResults,
} from "../../../../src/lib/catalog/shop-data.server";
import { DiscoverySection } from "../_components/discovery-section";
import { ProductListing } from "../_components/product-listing";
import { CommerceCustomerLink } from "./commerce-customer-link";
import { CompactModeControl, ShopCompactMode } from "../_components/compact-preference";
import { ShopTitle } from "../_components/shop-title";
import { ShopProductHeading } from "../_components/shop-product-heading";

export const metadata = {
  title: "Shop | Next Pull",
  description: "Explore collections, categories and products at Next Pull.",
};

function metadataImage(metadata: Record<string, unknown> | null | undefined) {
  const image = metadata?.image || metadata?.thumbnail;
  if (typeof image !== "string") return undefined;
  try {
    const url = new URL(image);
    return url.href;
    // return ["https:", "http:"].includes(url.protocol) ? image : undefined;
  } catch {
    return undefined;
  }
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseCollectionFilters(await searchParams, true);
  const destination = filters.browse ? browseDestination(filters.browse) : undefined;
  const locale = destination && (await cookies()).get("i18next")?.value === "ar" ? "ar" : "en";
  const title = destination && browseTitle(destination, locale);
  const showCollections = destination === "collections";
  return (
    <ShopCompactMode><section className="mx-auto max-w-360 px-gutter pb-24 pt-12 text-primary-500 sm:pt-16">
      <CommerceCustomerLink />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <ShopTitle title={title ?? "Find your next pull."} description={!destination ? "Explore collections and categories, then discover your next release." : undefined} />
        <CompactModeControl />
      </div>
      {(!destination || showCollections) && <Suspense
        fallback={
          <p className="mt-12" role="status">
            Loading collections and categories…
          </p>
        }
      >
        <Discovery collectionsOnly={showCollections} />
      </Suspense>}
      <section className="mt-6" aria-labelledby="all-products">
        <ShopProductHeading />
        <Suspense
          key={JSON.stringify(filters)}
          fallback={
            <p className="mt-6" role="status">
              Loading products…
            </p>
          }
        >
          <ShopProducts filters={filters} browseLabel={title} />
        </Suspense>
      </section>
    </section></ShopCompactMode>
  );
}

async function Discovery({ collectionsOnly }: { collectionsOnly: boolean }) {
  const [discovery] = await Promise.allSettled([listDiscovery()]);
  return discovery.status === "fulfilled" ? (
    <>
      {!collectionsOnly && discovery.value.collections.length === 0 &&
        discovery.value.categories.length === 0 && (
          <p className="mt-12 text-primary-400">
            Collections and categories will appear here when available.
          </p>
        )}
      <DiscoverySection
        title="Browse collections"
        path="/collections"
        items={discovery.value.collections
          .filter((item) => !!item.handle)
          .map((item) => {
            return {
              id: item.id,
              handle: item.handle!,
              name: item.title,
              image: metadataImage(item.metadata),
            };
          })}
      />
      {!collectionsOnly && <DiscoverySection
        title="Shop by category"
        path="/categories"
        items={discovery.value.categories
          .filter((item) => !!item.handle)
          .map((item) => {
            return {
              id: item.id,
              handle: item.handle,
              name: item.name,
              image: metadataImage(item.metadata),
            };
          })}
      />}
    </>
  ) : (
    <p className="mt-12 text-primary-400" role="status">
      Collections and categories are temporarily unavailable. Please try again
      later.
    </p>
  );
}

async function ShopProducts({
  filters,
  browseLabel,
}: {
  filters: ReturnType<typeof parseCollectionFilters>;
  browseLabel?: string;
}) {
  const result = await listProductResults(filters);

  if (result) {
    return <ProductListing result={result} filters={filters} browseLabel={browseLabel} />;
  }

  return (
    <div className="mt-6 border-y border-wax-line py-12">
      <p>Products are temporarily unavailable. Please try again later.</p>
      <a
        href="/shop"
        className="focus-ring mt-4 inline-block font-semibold underline underline-offset-4"
      >
        Try again
      </a>
    </div>
  );
}

export const instant = false;
