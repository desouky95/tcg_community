import type { Metadata } from "next";
import { cookies } from "next/headers";
import { legacyText } from "../../../../src/components/editorial-content";
import { EditorialPage } from "../../../../src/components/editorial-page";
import { getEditorialEntry, type EditorialEntry } from "../../../../src/lib/cms/editorial.server";

type Props = { params: Promise<{ slug: string }> };

/** Opening text of the page's first Markdown section, or of its older body when it has no sections, without headings and Markdown marks. */
function summary(entry: EditorialEntry, arabic: boolean) {
  const section = entry.sections?.find((item) => item.__component === "editorial.markdown");
  const body = entry.sections?.length ? (arabic ? section?.bodyAr : section?.bodyEn) : legacyText(entry, arabic ? "ar" : "en");
  const text = body
    ?.replace(/^#+ .*$/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return undefined;
  return text.length <= 160 ? text : `${text.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await getEditorialEntry("page", (await params).slug);
  if (!entry) return {};
  const arabic = (await cookies()).get("i18next")?.value === "ar";
  const title = arabic ? entry.titleAr : entry.titleEn;
  const description = summary(entry, arabic);
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  const url = origin ? new URL(`/pages/${encodeURIComponent(entry.slug)}`, origin).toString() : undefined;
  return {
    title: `${title} | Next Pull`,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: { type: "website", siteName: "Next Pull", title, description, url, locale: arabic ? "ar_EG" : "en_GB" },
    twitter: { card: "summary", title, description },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <EditorialPage kind="page" slug={slug} />;
}
