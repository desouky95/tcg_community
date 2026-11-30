import { TextLink } from "@tcg/ui-web/components/primitives";
import { cookies } from "next/headers";
import Link from "next/link";
import { getPublishedBlogPosts } from "#lib/cms/editorial.server";

export default async function BlogIndex() {
  const [posts, cookieStore] = await Promise.all([getPublishedBlogPosts(), cookies()]);
  const isArabic = cookieStore.get("i18next")?.value === "ar";
  const formatDate = new Intl.DateTimeFormat(isArabic ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeZone: "Africa/Cairo",
  });

  return (
    <div lang={isArabic ? "ar" : "en"} dir={isArabic ? "rtl" : "ltr"} className="mx-auto max-w-360 px-gutter py-12 sm:py-20">
      <section aria-labelledby="blog-heading" className="mx-auto max-w-[75ch]">
        <h1 id="blog-heading" className="mb-8 font-display text-4xl font-bold leading-tight sm:mb-10 sm:text-6xl">
          {isArabic ? "المدونة" : "Blog"}
        </h1>
        {posts.length === 0 ? (
          <p className="border-t border-wax-line pt-6 text-muted-foreground">
            {isArabic ? "لا توجد مقالات منشورة بعد." : "No posts published yet."}
          </p>
        ) : (
          <ul className="divide-y divide-wax-line border-y border-wax-line" role="list">
            {posts.map((post) => (
              <li key={post.slug} className="flex flex-col items-start gap-2 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8 sm:py-6">
                <h2 className="min-w-0 font-display text-xl font-semibold wrap-anywhere sm:text-2xl">
                  <TextLink asChild>
                    <Link href={`/blog/${encodeURIComponent(post.slug)}`}>
                      {isArabic ? post.titleAr : post.titleEn}
                    </Link>
                  </TextLink>
                </h2>
                <time dateTime={post.publishedAt} className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {formatDate.format(new Date(post.publishedAt))}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
