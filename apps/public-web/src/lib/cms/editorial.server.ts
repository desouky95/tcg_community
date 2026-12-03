import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { strapiApiOrigin } from "../clients/strapi.server";

const blocks = z.array(z.record(z.string(), z.unknown()));
const media = z.object({
  url: z.string(),
  alternativeText: z.string().nullish(),
  width: z.number().nullish(),
  height: z.number().nullish(),
});
const section = z.discriminatedUnion("__component", [
  z.object({
    __component: z.literal("editorial.markdown"),
    id: z.number(),
    bodyEn: z.string().nullish(),
    bodyAr: z.string().nullish(),
  }),
  z.object({
    __component: z.literal("editorial.products"),
    id: z.number(),
    headingEn: z.string().nullish(),
    headingAr: z.string().nullish(),
    products: z.array(z.object({ medusaId: z.string() })).nullish(),
  }),
]);
const editorialEntry = z.object({
  documentId: z.string(),
  titleEn: z.string(),
  titleAr: z.string(),
  slug: z.string(),
  publishedAt: z.iso.datetime().nullish(),
  cover: media.nullish(),
  excerptEn: z.string().nullish(),
  excerptAr: z.string().nullish(),
  sections: z.array(section).nullish(),
  contentEn: blocks.nullish(),
  contentAr: blocks.nullish(),
  markdownEn: z.string().nullish(),
  markdownAr: z.string().nullish(),
});

export type EditorialEntry = z.infer<typeof editorialEntry>;

const blogPost = editorialEntry.pick({ titleEn: true, titleAr: true, slug: true, cover: true, excerptEn: true, excerptAr: true }).extend({
  publishedAt: z.iso.datetime(),
});
export type BlogPostSummary = z.infer<typeof blogPost>;
const blogPage = z.object({
  data: z.array(blogPost),
  meta: z.object({ pagination: z.object({ pageCount: z.number().int().nonnegative() }) }),
});

function fetchPublishedEditorial(collection: "pages" | "blogs", params: Record<string, string>) {
  const url = new URL(`/api/${collection}`, strapiApiOrigin);
  url.search = new URLSearchParams({ ...params, status: "published" }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  return fetch(url, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export async function getEditorialEntry(
  kind: "page" | "blog",
  slug: string,
): Promise<EditorialEntry | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("strapi:storefront-content");

  const response = await fetchPublishedEditorial(kind === "page" ? "pages" : "blogs", {
    "filters[slug][$eq]": slug,
    "pagination[pageSize]": "1",
    "populate[sections][on][editorial.markdown]": "true",
    "populate[sections][on][editorial.products][populate][products][fields][0]": "medusaId",
    ...(kind === "blog" && { "populate[cover][fields]": "url,alternativeText,width,height" }),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Strapi ${kind} request failed (${response.status})`);

  const result = z.object({ data: z.array(editorialEntry) }).parse(await response.json());
  return result.data[0] ?? null;
}

export async function getPublishedBlogPosts() {
  "use cache";
  cacheLife("hours");
  cacheTag("strapi:storefront-content");

  const posts: z.infer<typeof blogPost>[] = [];
  let pageCount = 1;
  for (let page = 1; page <= pageCount; page++) {
    const response = await fetchPublishedEditorial("blogs", {
      fields: "titleEn,titleAr,slug,publishedAt,excerptEn,excerptAr",
      "populate[cover][fields]": "url,alternativeText,width,height",
      sort: "publishedAt:desc,slug:asc",
      "pagination[page]": String(page),
      "pagination[pageSize]": "100",
      "pagination[withCount]": "true",
    });
    // CMS without the blog type yet (deploy order): show no posts instead of failing the build.
    if (response.status === 404) return posts;
    if (!response.ok) throw new Error(`Strapi blog list request failed (${response.status})`);
    const result = blogPage.parse(await response.json());
    posts.push(...result.data);
    pageCount = result.meta.pagination.pageCount;
  }

  return posts;
}
