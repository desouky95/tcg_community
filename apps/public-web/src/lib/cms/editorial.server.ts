import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { strapiApiOrigin } from "../clients/strapi.server";

const blocks = z.array(z.record(z.string(), z.unknown()));
const editorialEntry = z.object({
  titleEn: z.string(),
  titleAr: z.string(),
  slug: z.string(),
  contentEn: blocks.nullish(),
  contentAr: blocks.nullish(),
});

export type EditorialEntry = z.infer<typeof editorialEntry>;

export async function getEditorialEntry(
  kind: "page" | "blog",
  slug: string,
): Promise<EditorialEntry | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("strapi:storefront-content");

  const url = new URL(`/api/${kind === "page" ? "pages" : "blogs"}`, strapiApiOrigin);
  url.search = new URLSearchParams({
    "filters[slug][$eq]": slug,
    status: "published",
    "pagination[pageSize]": "1",
  }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  const response = await fetch(url, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Strapi ${kind} request failed (${response.status})`);

  const result = z.object({ data: z.array(editorialEntry) }).parse(await response.json());
  return result.data[0] ?? null;
}
