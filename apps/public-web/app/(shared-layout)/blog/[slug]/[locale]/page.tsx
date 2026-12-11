import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blogOrigin, blogPath } from "#lib/cms/blog-path";
import { getStrapiURL } from "#lib/cms/homepage.server";
import { EditorialPage } from "../../../../../src/components/editorial-page";
import { getEditorialEntry } from "../../../../../src/lib/cms/editorial.server";

type Props = { params: Promise<{ slug: string; locale: string }> };

// Open Graph tags give shared links a title, summary and cover on Facebook, X and WhatsApp.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  if (locale !== "en" && locale !== "ar") notFound();
  const entry = await getEditorialEntry("blog", slug);
  if (!entry) notFound();
  const arabic = locale === "ar";
  const title = arabic ? entry.titleAr : entry.titleEn;
  const description = (arabic ? entry.excerptAr : entry.excerptEn) ?? undefined;
  const origin = blogOrigin();
  const url = origin ? new URL(blogPath(entry.slug, locale), origin).toString() : undefined;
  const images = entry.cover ? [{ url: getStrapiURL(entry.cover.url), alt: entry.cover.alternativeText ?? title }] : undefined;
  return {
    title: `${title} | Next Pull`,
    description,
    alternates: origin ? {
      canonical: url,
      languages: {
        en: new URL(blogPath(entry.slug, "en"), origin).toString(),
        ar: new URL(blogPath(entry.slug, "ar"), origin).toString(),
      },
    } : undefined,
    openGraph: {
      type: "article",
      siteName: "Next Pull",
      title,
      description,
      url,
      images,
      locale: arabic ? "ar_EG" : "en_GB",
      publishedTime: entry.publishedAt ?? undefined,
      alternateLocale: arabic ? "en_GB" : "ar_EG",
    },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images: images?.map((image) => image.url) },
  };
}

export default async function BlogPost({ params }: Props) {
  const { slug, locale } = await params;
  if (locale !== "en" && locale !== "ar") notFound();
  return <EditorialPage kind="blog" slug={slug} locale={locale} />;
}
