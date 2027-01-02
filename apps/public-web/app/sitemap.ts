import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listFilterOptions } from "../src/lib/catalog/shop-data.server";
import { sdk } from "../src/lib/clients/medusa";
import { blogOrigin, blogPath } from "../src/lib/cms/blog-path";
import { getPublishedBlogPosts, getPublishedPageSlugs } from "../src/lib/cms/editorial.server";
import { legalDocument, publishedLegalSlugs } from "../src/lib/legal/documents";

/** Store paths: every published product, plus the categories and collections that hold one. */
async function cataloguePaths() {
  const products: { handle: string; collection_id: string | null; categories?: { id: string }[] | null }[] = [];
  for (let offset = 0; ;) {
    const page = await sdk.store.product.list({ fields: "handle,collection_id,*categories", limit: 100, offset });
    products.push(...page.products);
    offset += page.products.length;
    if (!page.products.length || offset >= page.count) break;
  }
  const used = new Set(products.flatMap((product) => [product.collection_id, ...(product.categories ?? []).map(({ id }) => id)]));
  const { categories, collections } = await listFilterOptions();
  // Empty listings are left out, because search engines treat them as missing pages.
  const filled = ({ ids }: { ids: string[] }) => ids.some((id) => used.has(id));
  return [
    ...categories.filter(filled).map(({ handle }) => `/categories/${handle}`),
    ...collections.filter(filled).map(({ handle }) => `/collections/${handle}`),
    ...products.map(({ handle }) => `/shop/${handle}`),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const editorialOrigin = blogOrigin();
  if (!editorialOrigin) return [];
  const legalEntries = Promise.all(publishedLegalSlugs().map(async (slug) => {
    const [en, ar] = await Promise.all([legalDocument(slug, "en"), legalDocument(slug, "ar")]);
    return origin && en && ar ? ["en", "ar"].map((locale) => ({ url: new URL(`/${slug}?lang=${locale}`, origin).toString() })) : [];
  }));
  const [entries, posts, pages, catalogue] = await Promise.all([
    legalEntries,
    getPublishedBlogPosts().catch((error) => {
      console.error("Unable to include posts in the storefront sitemap", error);
      return [];
    }),
    getPublishedPageSlugs().catch((error) => {
      console.error("Unable to include pages in the storefront sitemap", error);
      return [];
    }),
    cataloguePaths().catch((error) => {
      console.error("Unable to include the catalogue in the storefront sitemap", error);
      return [];
    }),
  ]);
  const store = ["/", "/shop", "/blog", "/collector-disk", ...pages.map((slug) => `/pages/${encodeURIComponent(slug)}`), ...catalogue].map((path) => ({ url: new URL(path, editorialOrigin).toString() }));
  return [...store, ...entries.flat(), ...posts.flatMap(({ slug }) => {
    const en = new URL(blogPath(slug, "en"), editorialOrigin).toString();
    const ar = new URL(blogPath(slug, "ar"), editorialOrigin).toString();
    return [en, ar].map((url) => ({ url, alternates: { languages: { en, ar } } }));
  })];
}
