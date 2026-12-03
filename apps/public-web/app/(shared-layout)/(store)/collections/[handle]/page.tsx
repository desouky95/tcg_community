import type { Metadata } from "next";
import { getListingBanner } from "../../../../../src/lib/catalog/listing-banner.server";
import { listFilterOptions } from "../../../../../src/lib/catalog/shop-data.server";
import { ScopedListing } from "../../_components/scoped-listing";

export const instant = false;

// Open Graph tags give shared links a title, summary and collection image on Facebook, X and WhatsApp.
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  const collection = (await listFilterOptions().catch(() => undefined))?.collections.find((item) => item.handle === handle);
  if (!collection) return {};
  const title = collection.name;
  const { description } = collection;
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const url = origin ? new URL(`/collections/${handle}`, origin).toString() : undefined;
  // Medusa collection image first, then the CMS listing banner.
  const image = collection.image ?? (await getListingBanner("collection", collection.id));
  const images = image ? [{ url: origin ? new URL(image, origin).toString() : image, alt: title }] : [];
  return {
    title: `${title} | Next Pull`,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: { type: "website", siteName: "Next Pull", title, description, url, images },
    twitter: { card: images.length ? "summary_large_image" : "summary", title, description, images: images.map((item) => item.url) },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ handle }, query] = await Promise.all([params, searchParams]);
  return <ScopedListing kind="collection" handle={handle} query={query} />;
}
