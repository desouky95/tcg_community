import { Breadcrumbs } from "@tcg/ui-web";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import Link from "next/link";
import { notFound } from "next/navigation";
import { parseCollectionFilters } from "../../../../src/lib/catalog/collection-queries";
import { getListingBanner } from "../../../../src/lib/catalog/listing-banner.server";
import { categoryTrail, listFilterOptions } from "../../../../src/lib/catalog/shop-data.server";
import { ListingHeader } from "./listing-header";
import { indexScope, ListingProducts } from "./listing-products";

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
  const image = await getListingBanner(kind, current.id);

  return (
    <section className="mx-auto max-w-360 px-gutter pb-24 pt-6 text-primary-500 sm:pt-10">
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
