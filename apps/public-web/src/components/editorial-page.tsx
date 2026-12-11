import type { BlogLocale } from "../lib/cms/blog-path";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { EditorialContent } from "./editorial-content";
import { BlogComments, BlogCommentsFallback } from "./editorial/blog-comments";
import { getEditorialEntry } from "../lib/cms/editorial.server";

export async function EditorialPage({ kind, slug, locale: blogLocale }: { kind: "page" | "blog"; slug: string; locale?: BlogLocale }) {
  const entry = await getEditorialEntry(kind, slug);
  if (!entry) notFound();
  const locale = blogLocale ?? ((await cookies()).get("i18next")?.value === "ar" ? "ar" : "en");
  const comments = kind === "blog" && (
    <Suspense fallback={<BlogCommentsFallback />}>
      <BlogComments blogDocumentId={entry.documentId} slug={entry.slug} locale={locale} />
    </Suspense>
  );
  return <EditorialContent entry={entry} locale={locale} kind={kind} comments={comments} />;
}
