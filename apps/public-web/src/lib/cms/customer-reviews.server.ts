import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { API_URL } from "../clients/adonis.server";
import { strapiApiOrigin } from "../clients/strapi.server";

const response = z.object({
  data: z.array(z.object({ documentId: z.string(), name: z.string(), rating: z.number(), text: z.string() })),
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
    fields: "name,rating,text",
    sort: "createdAt:desc",
    "pagination[pageSize]": "100",
  }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  const result = await fetch(url, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : undefined });
  if (!result.ok) throw new Error(`Strapi customer review request failed (${result.status})`);
  const { data, meta } = response.parse(await result.json());
  const average = data.length ? data.reduce((sum, { rating }) => sum + rating, 0) / data.length : 0;
  return { reviews: data.slice(0, 12), average, count: meta.pagination.total };
}

/** Whether this shopper may review Next Pull: signed in, with an order that was not canceled. */
export async function reviewAccess(): Promise<"guest" | "eligible" | "no_order"> {
  // shortcut: checks the latest 20 orders, one page of the account endpoint.
  const result = await fetch(`${API_URL.replace(/\/$/, "")}/account/commerce/orders`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
    redirect: "manual",
  });
  if (result.status === 401) return "guest";
  if (!result.ok) throw new Error(`Order lookup failed (${result.status})`);
  const { orders } = z.object({ orders: z.array(z.object({ status: z.string() })) }).parse(await result.json());
  return orders.some(({ status }) => status !== "canceled") ? "eligible" : "no_order";
}
