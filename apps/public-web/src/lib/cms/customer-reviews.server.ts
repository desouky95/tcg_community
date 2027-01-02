import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { strapiApiOrigin } from "../clients/strapi.server";
import { mediaURL } from "./homepage.server";

const response = z.object({
  data: z.array(z.object({
    documentId: z.string(),
    name: z.string(),
    rating: z.number(),
    text: z.string(),
    verifiedBuyer: z.boolean().nullish(),
    image: z.object({ url: z.string() }).nullish(),
  })),
  meta: z.object({ pagination: z.object({ total: z.number() }) }),
});

/** Published reviews, newest first. shortcut: the average covers the newest 100; add an aggregate route past that. */
export async function getCustomerReviews() {
  "use cache";
  cacheLife("hours");
  cacheTag("strapi:storefront-content");

  const url = new URL("/api/customer-reviews", strapiApiOrigin);
  url.search = new URLSearchParams({
    status: "published",
    fields: "name,rating,text,verifiedBuyer",
    "populate[image][fields][0]": "url",
    sort: "createdAt:desc",
    "pagination[pageSize]": "100",
  }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  const result = await fetch(url, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
  if (!result.ok) throw new Error(`Strapi customer review request failed (${result.status})`);
  const { data, meta } = response.parse(await result.json());
  const average = data.length ? data.reduce((sum, { rating }) => sum + rating, 0) / data.length : 0;
  const reviews = data.slice(0, 12).map(({ image, ...review }) => ({ ...review, image: image ? mediaURL(image) : undefined }));
  return { reviews, average, count: meta.pagination.total };
}
