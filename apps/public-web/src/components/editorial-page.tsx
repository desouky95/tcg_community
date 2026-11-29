import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { EditorialContent } from "./editorial-content";
import { getEditorialEntry } from "../lib/cms/editorial.server";

export async function EditorialPage({ kind, slug }: { kind: "page" | "blog"; slug: string }) {
  const entry = await getEditorialEntry(kind, slug);
  if (!entry) notFound();
  const locale = (await cookies()).get("i18next")?.value === "ar" ? "ar" : "en";
  return <EditorialContent entry={entry} locale={locale} />;
}
