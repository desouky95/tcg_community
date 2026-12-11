import Link from "next/link";
import { blogPath } from "#lib/cms/blog-path";
import type { BlogPostSummary } from "#lib/cms/editorial.server";
import { safeImage } from "../../../../src/components/editorial/safe-url";

type EntryProps = { post: BlogPostSummary; isArabic: boolean; date: Intl.DateTimeFormat };

function copy(post: BlogPostSummary, isArabic: boolean) {
  return {
    title: isArabic ? post.titleAr : post.titleEn,
    excerpt: (isArabic ? post.excerptAr : post.excerptEn) || (isArabic ? post.excerptEn : post.excerptAr),
    href: blogPath(post.slug, isArabic ? "ar" : "en"),
    cover: post.cover?.url ? safeImage(post.cover.url) : undefined,
  };
}

/** Cover is decorative here: the title link carries the name, so the image link is hidden from AT and tab order. */
function Cover({ src, href, post, className, eager }: { src: string; href: string; post: BlogPostSummary; className: string; eager?: boolean }) {
  return (
    <Link href={href} tabIndex={-1} aria-hidden="true" className={`block overflow-hidden rounded-xl bg-muted ${className}`}>
      <img
        src={src}
        alt=""
        width={post.cover?.width ?? undefined}
        height={post.cover?.height ?? undefined}
        loading={eager ? "eager" : "lazy"}
        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] motion-safe:group-hover:scale-[1.03]"
      />
    </Link>
  );
}

const titleLink =
  "focus-ring rounded-sm underline decoration-transparent decoration-2 underline-offset-[0.2em] transition-[text-decoration-color] duration-200 group-hover:decoration-secondary-500 hover:decoration-secondary-500";

export function FeaturedPost({ post, isArabic, date }: EntryProps) {
  const { title, excerpt, href, cover } = copy(post, isArabic);
  return (
    <article className={`group grid gap-6 border-b border-wax-line pb-10 sm:pb-14 ${cover ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-12" : ""}`}>
      {cover && <Cover src={cover} href={href} post={post} eager className="aspect-[16/10]" />}
      <div className={`flex flex-col gap-4 ${cover ? "" : "max-w-[68ch]"}`}>
        <time dateTime={post.publishedAt} className="font-display text-sm font-semibold text-muted-foreground tabular-nums">
          {date.format(new Date(post.publishedAt))}
        </time>
        <h2 className="font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.03em] text-balance wrap-anywhere">
          <Link href={href} className={titleLink}>{title}</Link>
        </h2>
        {excerpt && <p className="max-w-[60ch] text-lg leading-relaxed text-muted-foreground">{excerpt}</p>}
      </div>
    </article>
  );
}

export function PostRow({ post, isArabic, date }: EntryProps) {
  const { title, excerpt, href, cover } = copy(post, isArabic);
  return (
    <li className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5 gap-y-2 py-7 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:gap-x-8 sm:py-8">
      {cover ? (
        <Cover src={cover} href={href} post={post} className="col-start-2 row-span-2 aspect-[4/3] w-24 sm:col-start-1 sm:row-span-1 sm:w-44" />
      ) : (
        <span aria-hidden="true" className="hidden sm:block" />
      )}
      <div className="col-start-1 row-start-1 flex min-w-0 flex-col gap-2 sm:col-start-2">
        <h2 className="font-display text-xl leading-snug font-semibold tracking-tight text-balance wrap-anywhere sm:text-2xl">
          <Link href={href} className={titleLink}>{title}</Link>
        </h2>
        {excerpt && <p className="line-clamp-2 max-w-[60ch] leading-relaxed text-muted-foreground">{excerpt}</p>}
      </div>
      <time
        dateTime={post.publishedAt}
        className="col-start-1 row-start-2 text-sm text-muted-foreground tabular-nums sm:col-start-3 sm:row-start-1 sm:pt-1.5"
      >
        {date.format(new Date(post.publishedAt))}
      </time>
    </li>
  );
}
