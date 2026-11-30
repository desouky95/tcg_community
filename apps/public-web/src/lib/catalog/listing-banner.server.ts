import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { strapiApiOrigin } from "../clients/strapi.server";
import { getStrapiURL } from "../cms/homepage.server";

async function fetchBannerImage(kind: "category" | "collection", id: string) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag("strapi:storefront-content");

  const url = new URL("/api/listing-banners", strapiApiOrigin);
  url.search = new URLSearchParams({
    status: "published",
    "filters[kind][$eq]": kind,
    [`filters[${kind === "category" ? "categoryId" : "collection"}][$eq]`]: id,
    sort: "publishedAt:desc",
    "pagination[pageSize]": "1",
    populate: "image",
  }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  const response = await fetch(url, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok)
    throw new Error(`Strapi banner request failed (${response.status})`);
  const image: unknown = (await response.json()).data?.[0]?.image?.url;
  return typeof image === "string" ? getStrapiURL(image) : undefined;
}

/** Throws inside the cache so failures are not cached; the page falls back to text. */
export function getListingBanner(kind: "category" | "collection", id: string) {
  return fetchBannerImage(kind, id).catch(() => undefined);
}
