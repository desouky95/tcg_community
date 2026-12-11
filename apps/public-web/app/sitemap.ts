import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { blogOrigin, blogPath } from "../src/lib/cms/blog-path";
import { getPublishedBlogPosts } from "../src/lib/cms/editorial.server";
import { legalDocument, publishedLegalSlugs } from "../src/lib/legal/documents";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const editorialOrigin = blogOrigin();
  if (!editorialOrigin) return [];
  const legalEntries = Promise.all(publishedLegalSlugs().map(async (slug) => {
    const [en, ar] = await Promise.all([legalDocument(slug, "en"), legalDocument(slug, "ar")]);
    return origin && en && ar ? ["en", "ar"].map((locale) => ({ url: new URL(`/${slug}?lang=${locale}`, origin).toString() })) : [];
  }));
  const [entries, posts] = await Promise.all([
    legalEntries,
    getPublishedBlogPosts().catch((error) => {
      console.error("Unable to include posts in the storefront sitemap", error);
      return [];
    }),
  ]);
  return [...entries.flat(), ...posts.flatMap(({ slug }) => {
    const en = new URL(blogPath(slug, "en"), editorialOrigin).toString();
    const ar = new URL(blogPath(slug, "ar"), editorialOrigin).toString();
    return [en, ar].map((url) => ({ url, alternates: { languages: { en, ar } } }));
  })];
}
