import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getPublishedBlogPosts } from "#lib/cms/editorial.server";
import { FeaturedPost, PostRow } from "./_components/blog-post-entries";

export const metadata: Metadata = {
  title: "Blog | Next Pull",
  description: "Collector guides, new releases and buying advice for trading cards and stickers in Egypt.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndex() {
  // cookies() first makes the page dynamic, so Strapi is read at request time with the runtime token, not at build.
  const cookieStore = await cookies();
  const posts = await getPublishedBlogPosts();
  const isArabic = cookieStore.get("i18next")?.value === "ar";
  const date = new Intl.DateTimeFormat(isArabic ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeZone: "Africa/Cairo",
  });
  const [featured, ...rest] = posts;

  return (
    <div
      lang={isArabic ? "ar" : "en"}
      dir={isArabic ? "rtl" : "ltr"}
      className="mx-auto max-w-360 px-gutter py-12 text-foreground selection:bg-signature-lime-300 selection:text-primary-500 sm:py-20"
    >
      <section aria-labelledby="blog-heading">
        <h1
          id="blog-heading"
          className="mb-10 font-display text-[clamp(3rem,7vw,6rem)] leading-none font-bold tracking-[-0.035em] sm:mb-14"
        >
          {isArabic ? "المدونة" : "Blog"}
        </h1>
        {!featured ? (
          <p className="border-t border-wax-line pt-6 text-muted-foreground">
            {isArabic ? "لا توجد مقالات منشورة بعد." : "No posts published yet."}
          </p>
        ) : (
          <>
            <FeaturedPost post={featured} isArabic={isArabic} date={date} />
            {rest.length > 0 && (
              <ul role="list" className="divide-y divide-wax-line border-b border-wax-line">
                {rest.map((post) => (
                  <PostRow key={post.slug} post={post} isArabic={isArabic} date={date} />
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
