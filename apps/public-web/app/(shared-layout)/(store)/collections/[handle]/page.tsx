import { ScopedListing } from "../../_components/scoped-listing";

export const instant = false;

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
