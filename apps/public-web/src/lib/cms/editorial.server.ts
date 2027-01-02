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
  formats: z.record(z.string(), z.object({ url: z.string(), width: z.number().positive() })).nullish().catch(undefined),
});
const text = z.string().nullish();
const heading = { headingEn: text, headingAr: text };
const body = { bodyEn: text, bodyAr: text };
const link = z.object({ href: text, labelEn: text, labelAr: text });
const card = z.object({
  id: z.number(),
  titleEn: text,
  titleAr: text,
  ...body,
  subtitleEn: text,
  subtitleAr: text,
  highlightsEn: text,
  highlightsAr: text,
  image: media.nullish(),
  addressEn: text,
  addressAr: text,
  mapQuery: text,
  links: z.array(link).nullish(),
});
const answer = z.object({ id: z.number(), questionEn: text, questionAr: text, answerEn: text, answerAr: text });
const galleryImage = z.object({
  id: z.number(),
  image: media.nullish(),
  altEn: text,
  altAr: text,
  captionEn: text,
  captionAr: text,
});
const imageFields = "url,alternativeText,width,height,formats";

const section = z.discriminatedUnion("__component", [
  z.object({
    __component: z.literal("editorial.markdown"),
    id: z.number(),
    ...heading,
    ...body,
  }),
  z.object({
    __component: z.literal("editorial.products"),
    id: z.number(),
    ...heading,
    products: z.array(z.object({ medusaId: z.string() })).nullish(),
  }),
  z.object({ __component: z.literal("editorial.cards"), id: z.number(), ...heading, items: z.array(card).nullish() }),
  z.object({ __component: z.literal("editorial.callout"), id: z.number(), ...heading, ...body }),
  z.object({ __component: z.literal("editorial.cta"), id: z.number(), ...heading, ...body, link: link.nullish() }),
  z.object({ __component: z.literal("editorial.faq"), id: z.number(), ...heading, items: z.array(answer).nullish() }),
  z.object({ __component: z.literal("editorial.gallery"), id: z.number(), ...heading, items: z.array(galleryImage).nullish() }),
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
  showTableOfContents: z.boolean().nullish(),
  sections: z.array(z.unknown()).nullish().transform((sections) => sections?.flatMap((value) => {
    const result = section.safeParse(value);
    return result.success ? [result.data] : [];
  })),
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

function fetchPublishedEditorial(collection: "pages" | "blogs", params: Record<string, string>, signal?: AbortSignal) {
  const url = new URL(`/api/${collection}`, strapiApiOrigin);
  url.search = new URLSearchParams({ ...params, status: "published" }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  return fetch(url, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    signal,
  });
}

export async function hasPublishedBlogPost(slug: string): Promise<boolean> {
  const response = await fetchPublishedEditorial("blogs", {
    "filters[slug][$eq]": slug,
    "fields[0]": "slug",
    "pagination[pageSize]": "1",
    "pagination[withCount]": "false",
  }, AbortSignal.timeout(3000));
  if (response.status === 404) return false;
  if (!response.ok) throw new Error(`Strapi blog lookup failed (${response.status})`);
  const result = z.object({ data: z.array(z.object({ slug: z.string() })) }).parse(await response.json());
  return result.data.some((post) => post.slug === slug);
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
    ...(kind === "blog" && {
      "populate[cover][fields]": "url,alternativeText,width,height",
      "populate[sections][on][editorial.cards][populate][items][populate][links]": "true",
      "populate[sections][on][editorial.cards][populate][items][populate][image][fields]": imageFields,
      "populate[sections][on][editorial.callout]": "true",
      "populate[sections][on][editorial.cta][populate][link]": "true",
      "populate[sections][on][editorial.faq][populate][items]": "true",
      "populate[sections][on][editorial.gallery][populate][items][populate][image][fields]": imageFields,
    }),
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

/** Slugs of published CMS pages, for the sitemap. shortcut: first 100 only, add paging if pages ever pass that. */
export async function getPublishedPageSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag("strapi:storefront-content");

  const response = await fetchPublishedEditorial("pages", { "fields[0]": "slug", "pagination[pageSize]": "100" });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`Strapi page list request failed (${response.status})`);
  const { data } = z.object({ data: z.array(z.object({ slug: z.string() })) }).parse(await response.json());
  return data.map(({ slug }) => slug);
}
