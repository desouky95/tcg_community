import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "../clients/medusa";
import { medusaTag } from "#lib/catalog/medusa-cache-tags";
import type { AttributeValue } from "#lib/catalog/product-facts";

export async function resolveStoreRegion(): Promise<string | undefined> {
  const configured = process.env.NEXT_PUBLIC_DEFAULT_REGION?.trim();
  if (!configured) return undefined;
  if (configured.startsWith("reg_")) return configured;
  for (let offset = 0; ;) {
    const { regions, count } = await sdk.store.region.list({
      limit: 100,
      offset,
      fields: "*countries",
    });
    const region = regions.find((item) =>
      item.countries?.some(
        (country) => country.iso_2?.toLowerCase() === configured.toLowerCase(),
      ),
    );
    if (region) return region.id;
    offset += regions.length;
    if (!regions.length || offset >= count) return undefined;
  }
}

export async function getCachedStoreRegion() {
  "use cache";
  cacheLife("hours");
  cacheTag(medusaTag.regions);
  return resolveStoreRegion();
}

export async function getCachedStoreCurrency() {
  "use cache";
  cacheLife("hours");
  cacheTag(medusaTag.regions);
  const regionId = await resolveStoreRegion();
  if (!regionId) return undefined;
  const { region } = await sdk.store.region.retrieve(regionId, { fields: "id,currency_code" });
  return { regionId, currencyCode: region.currency_code };
}

export async function getProductDetail(identifier: string) {
  let regionId: string | undefined;
  try {
    regionId = await getCachedStoreRegion();
  } catch {
    /* Show product without regional pricing. */
  }
  try {
    return await loadProductDetail(identifier, regionId);
  } catch {
    return { kind: "unavailable" as const };
  }
}

// Throws instead of returning "unavailable", and takes the region from outside, so a failed Medusa call is never cached.
async function loadProductDetail(identifier: string, regionId: string | undefined) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(medusaTag.products);
  const fields = regionId
    ? "+description,+metadata,*categories,+variants.metadata,*type,*variants.calculated_price,+variants.inventory_quantity,*images"
    : "+description,+metadata,*categories,+variants.metadata,*type,+variants.inventory_quantity,*images";
  const query = identifier.startsWith("prod_")
    ? { id: [identifier] }
    : { handle: [identifier] };
  const options = {
    ...(regionId ? { region_id: regionId } : {}),
    fields,
    limit: 1,
  };
  const { products } = await sdk.store.product.list({ ...query, ...options });
  let product = products.find(
    (item) => item.id === identifier || item.handle === identifier,
  );
  if (!product && identifier.startsWith("prod_")) {
    const byHandle = await sdk.store.product.list({
      handle: [identifier],
      ...options,
    });
    product = byHandle.products.find((item) => item.handle === identifier);
  }
  if (!product) return { kind: "not-found" as const };
  // Card details are extra: without them the product still shows, until the next revalidation.
  const { product_attribute_values } = await sdk.client
    .fetch<{ product_attribute_values: (AttributeValue | null)[] }>(`/store/products/${product.id}/attributes`)
    .catch(() => ({ product_attribute_values: [] }));
  return { kind: "ready" as const, product: { ...product, product_attribute_values }, regionId };
}
