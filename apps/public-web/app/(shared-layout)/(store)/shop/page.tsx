import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { Breadcrumbs } from "@tcg/ui-web/components/patterns/breadcrumbs";
import { LinkChips } from "@tcg/ui-web/components/patterns/link-chips";
import Link from "next/link";
import { Suspense } from "react";
import { parseCollectionFilters } from "../../../../src/lib/catalog/collection-queries";
import { getCategoryChips } from "../../../../src/lib/catalog/category-chips.server";
import { listFilterOptions } from "../../../../src/lib/catalog/shop-data.server";
import { ListingHeader } from "../_components/listing-header";
import { ListingProducts } from "../_components/listing-products";
import { CommerceCustomerLink } from "./commerce-customer-link";

export const metadata = {
  title: "Shop | Next Pull",
  description: "Explore collections, categories and products at Next Pull.",
  alternates: { canonical: "/shop" },
};

export const instant = false;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseCollectionFilters(await searchParams);
  return (
    <section className="mx-auto max-w-360 px-gutter pb-24 pt-6 text-brand-ink sm:pt-10">
      <CommerceCustomerLink />
      <Breadcrumbs
        className="mb-3"
        Link={Link}
        origin={process.env.NEXT_PUBLIC_STOREFRONT_URL}
        items={[{ label: "Home", href: "/" }, { label: "Shop" }]}
      />
      <ListingHeader title="Shop" />
      {/* Unkeyed: on filter changes the old results stay, dimmed, while the new ones load. */}
      <Suspense
        fallback={
          <BrandLoader className="mt-6" label="Loading products…" />
        }
      >
        <ShopProducts filters={filters} />
      </Suspense>
    </section>
  );
}

async function ShopProducts({
  filters,
}: {
  filters: ReturnType<typeof parseCollectionFilters>;
}) {
  // Category chips, and category and collection filters, are hidden when their options fail to load.
  const facets = await listFilterOptions().catch(() => undefined);
  // Chips leave the page and drop the search, so a search or an existing category selection gets the filter instead.
  // So do the attribute filters the CMS hides the chips for.
  const chips =
    facets && !filters.q && !filters.category.length
      ? await getCategoryChips(facets.categories, undefined, filters.attr)
      : [];
  return (
    <>
      <LinkChips label="Shop by category" items={chips} Link={Link} className="mt-5" />
      <ListingProducts filters={filters} facets={chips.length ? { collections: facets?.collections } : (facets ?? {})} />
    </>
  );
}
