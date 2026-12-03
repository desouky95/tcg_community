import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getStrapiURL } from "#lib/cms/homepage.server";
import { EditorialPage } from "../../../../src/components/editorial-page";
import { getEditorialEntry } from "../../../../src/lib/cms/editorial.server";

type Props = { params: Promise<{ slug: string }> };

// Open Graph tags give shared links a title, summary and cover on Facebook, X and WhatsApp.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getEditorialEntry("blog", slug);
  if (!entry) return {};
  const arabic = (await cookies()).get("i18next")?.value === "ar";
  const title = arabic ? entry.titleAr : entry.titleEn;
  const description = (arabic ? entry.excerptAr : entry.excerptEn) ?? undefined;
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const url = origin ? new URL(`/blog/${entry.slug}`, origin).toString() : undefined;
  const images = entry.cover ? [{ url: getStrapiURL(entry.cover.url), alt: entry.cover.alternativeText ?? title }] : undefined;
  return {
    title: `${title} | Next Pull`,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      type: "article",
      siteName: "Next Pull",
      title,
      description,
      url,
      images,
      locale: arabic ? "ar_EG" : "en_GB",
      publishedTime: entry.publishedAt ?? undefined,
    },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images: images?.map((image) => image.url) },
  };
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;
  return <EditorialPage kind="blog" slug={slug} />;
}
