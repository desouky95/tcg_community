import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { strapiApiOrigin } from "../clients/strapi.server";
import type { FilterOption } from "./shop-data.server";

const chipRow = z.object({
  chips: z.array(z.object({ categoryId: z.string().nullish(), label: z.string().nullish() })),
});

/** The published Strapi chips for the shop page, or for one category page. Empty when not configured. */
async function fetchConfiguredChips(categoryId?: string) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag("strapi:storefront-content");

  const url = new URL("/api/category-chip-rows", strapiApiOrigin);
  url.search = new URLSearchParams({
    status: "published",
    "filters[page][$eq]": categoryId ? "category" : "shop",
    ...(categoryId ? { "filters[categoryId][$eq]": categoryId } : {}),
    sort: "publishedAt:desc",
    "pagination[pageSize]": "1",
    populate: "chips",
  }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  const response = await fetch(url, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok)
    throw new Error(`Strapi category chips request failed (${response.status})`);
  return z.array(chipRow).parse((await response.json()).data)[0]?.chips ?? [];
}

/**
 * Category links for the shop page, or for `current`'s category page. Strapi picks, orders and renames them;
 * without usable Strapi chips they are the Medusa top-level categories, or `current`'s direct children.
 */
export async function getCategoryChips(categories: FilterOption[], current?: FilterOption) {
  // Throws inside the cache so failures are not cached.
  const configured = await fetchConfiguredChips(current?.id).catch((error) => {
    console.error("Category chips from Strapi are unavailable; showing Medusa categories", error);
    return [];
  });
  const byId = new Map(categories.map((category) => [category.id, category]));
  // Keyed by category, so one picked twice shows once. Disabled and deleted categories are not in `categories`.
  const picked = new Map(
    configured.flatMap(({ categoryId, label }) => {
      const category = byId.get(categoryId ?? "");
      return category ? [[category.id, { ...category, name: label?.trim() || category.name }] as const] : [];
    }),
  );
  const depth = current ? current.depth + 1 : 0;
  const chips = picked.size
    ? [...picked.values()]
    : categories.filter((category) => category.depth === depth && (!current || current.ids.includes(category.id)));
  return chips.map(({ name, handle }) => ({ label: name, href: `/categories/${handle}` }));
}
