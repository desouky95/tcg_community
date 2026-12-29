import type { Metadata } from "next";
import { Breadcrumbs } from "@tcg/ui-web/components/patterns/breadcrumbs";
import { LinkChips } from "@tcg/ui-web/components/patterns/link-chips";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import Link from "next/link";
import { notFound } from "next/navigation";
import { parseCollectionFilters } from "../../../../src/lib/catalog/collection-queries";
import { getCategoryChips } from "../../../../src/lib/catalog/category-chips.server";
import { getListingBanner } from "../../../../src/lib/catalog/listing-banner.server";
import { categoryTrail, listFilterOptions } from "../../../../src/lib/catalog/shop-data.server";
import { ListingHeader } from "./listing-header";
import { indexScope, ListingProducts } from "./listing-products";

// Open Graph tags give shared links a title, summary and image on Facebook, X and WhatsApp.
export async function listingMetadata(kind: "category" | "collection", handle: string): Promise<Metadata> {
  const options = await listFilterOptions().catch(() => undefined);
  const listing = (kind === "category" ? options?.categories : options?.collections)?.find((item) => item.handle === handle);
  if (!listing) return {};
  const title = listing.name;
  const { description } = listing;
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const url = origin ? new URL(`/${kind === "category" ? "categories" : "collections"}/${handle}`, origin).toString() : undefined;
  // Medusa collection image first, then the CMS listing banner.
  const image = listing.image ?? (await getListingBanner(kind, listing.id));
  const images = image ? [{ url: origin ? new URL(image, origin).toString() : image, alt: title }] : [];
  return {
    title: `${title} | Next Pull`,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: { type: "website", siteName: "Next Pull", title, description, url, images },
    twitter: { card: images.length ? "summary_large_image" : "summary", title, description, images: images.map((item) => item.url) },
  };
}

/** Category and collection pages: the shop listing locked to one of them. */
export async function ScopedListing({
  kind,
  handle,
  query,
}: {
  kind: "category" | "collection";
  handle: string;
  query: Record<string, string | string[] | undefined>;
}) {
  const label = kind === "category" ? "Category" : "Collection";
  let options;
  try {
    options = await listFilterOptions();
  } catch {
    return (
      <section className="mx-auto max-w-360 px-gutter py-section">
        <h1 className="font-display text-3xl font-semibold">
          {label} unavailable
        </h1>
        <p className="mt-4">
          We couldn’t load this {kind}. Please try again later.
        </p>
        <TextLink asChild className="mt-5">
          <Link href="/shop">Browse the shop</Link>
        </TextLink>
      </section>
    );
  }
  const current = (
    kind === "category" ? options.categories : options.collections
  ).find((option) => option.handle === handle);
  if (!current) notFound();
  const [image, chips] = await Promise.all([
    getListingBanner(kind, current.id),
    kind === "category" ? getCategoryChips(options.categories, current) : [],
  ]);

  return (
    <section className="mx-auto max-w-360 px-gutter pb-24 pt-6 text-brand-ink sm:pt-10">
      <Breadcrumbs
        className="mb-3"
        Link={Link}
        origin={process.env.NEXT_PUBLIC_STOREFRONT_URL}
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          ...(kind === "category"
            ? categoryTrail(options.categories, current.id).slice(0, -1)
            : []),
          { label: current.name },
        ]}
      />
      <ListingHeader
        key={image}
        title={current.name}
        description={current.description}
        image={image}
      />
      <LinkChips label={`Browse ${current.name}`} items={chips} Link={Link} className="mt-5" />
      <ListingProducts
        filters={parseCollectionFilters(query)}
        facets={
          kind === "category"
            ? { collections: options.collections }
            : { categories: options.categories }
        }
        scope={
          kind === "category"
            ? { category_id: current.ids }
            : { collection_id: current.ids }
        }
        from={new URLSearchParams({ [kind]: handle }).toString()}
        scopeIndex={indexScope(
          kind,
          kind === "category" ? options.categories : options.collections,
          current.ids,
        )}
      />
    </section>
  );
}
