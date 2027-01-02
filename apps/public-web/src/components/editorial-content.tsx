import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { blogPath } from "../lib/cms/blog-path";
import { BlogSectionContent, blogSectionText, editorialHeading } from "./editorial/blog-sections";
import { createElement, Suspense, type ReactNode } from "react";
import type { EditorialEntry } from "../lib/cms/editorial.server";
import { EditorialMarkdown, proseClassName } from "./editorial/editorial-markdown";
import { ProductRail, ProductRailFallback } from "./editorial/product-rail";
import { safeHref, safeImage } from "./editorial/safe-url";
import { BlogShare } from "./editorial/blog-share";

type Locale = "en" | "ar";
type Props = { entry: EditorialEntry; locale: Locale; kind: "page" | "blog"; comments?: ReactNode };
type Block = {
  type: string;
  text?: string;
  level?: number;
  format?: string;
  url?: string;
  children?: Block[];
  image?: { url: string; alternativeText?: string | null; width?: number; height?: number };
};

function renderBlock(block: Block, key: string): ReactNode {
  const children = block.children?.map((child, index) => renderBlock(child, `${key}-${index}`));
  switch (block.type) {
    case "text": return block.text;
    case "bold": return <strong key={key}>{children}</strong>;
    case "italic": return <em key={key}>{children}</em>;
    case "underline": return <u key={key}>{children}</u>;
    case "strikethrough": return <del key={key}>{children}</del>;
    case "code": return <code key={key}>{children}</code>;
    case "link": {
      const href = block.url ? safeHref(block.url) : undefined;
      return href ? <a key={key} href={href}>{children}</a> : <span key={key}>{children}</span>;
    }
    case "paragraph": return <p key={key}>{children}</p>;
    case "heading": {
      const level = Math.min(6, Math.max(2, block.level ?? 2));
      return createElement(`h${level}`, { key }, children);
    }
    case "quote": return <blockquote key={key}>{children}</blockquote>;
    case "list": return block.format === "ordered"
      ? <ol key={key}>{children}</ol>
      : <ul key={key}>{children}</ul>;
    case "list-item": return <li key={key}>{children}</li>;
    case "image": {
      const image = block.image;
      const src = image?.url ? safeImage(image.url) : undefined;
      return src ? <img key={key} src={src} alt={image?.alternativeText ?? ""} width={image?.width} height={image?.height} className="h-auto max-w-full" /> : null;
    }
    default: return <span key={key}>{children}</span>;
  }
}

/** Inline pieces of one sentence join as they are; separate blocks get a space. */
function blockText(blocks: Block[]): string {
  return blocks.map((b) => b.text ?? blockText(b.children ?? [])).join(blocks.some((b) => b.type === "text") ? "" : " ");
}

/** Locale value when it has content, otherwise the other locale's. */
function pick<T>(locale: Locale, en: T | null | undefined, ar: T | null | undefined, filled: (v: T) => boolean) {
  const [first, second] = locale === "ar" ? [ar, en] : [en, ar];
  return first != null && filled(first) ? first : second != null && filled(second) ? second : undefined;
}
const hasText = (v: string) => v.trim().length > 0;

const markdownLine = /^\s*(#{1,6}\s|[-*+]\s|>\s?|\d+\.\s|\||```|---\s*$)/;

/** Editors paste Markdown into the Blocks editor; it arrives as plain-text paragraphs, one per line. */
function pastedMarkdown(blocks: Block[]) {
  const lines = blocks.map((b) =>
    b.type === "paragraph" && b.children?.every((c) => c.type === "text" && Object.keys(c).every((k) => k === "type" || k === "text"))
      ? b.children.map((c) => c.text ?? "").join("")
      : null,
  );
  if (lines.some((l) => l === null) || !lines.some((l) => markdownLine.test(l!))) return undefined;
  return lines.join("\n");
}

/** Language a picked value came from, so fallback text keeps its own lang/dir. */
function sourceLocale(locale: Locale, value: unknown, en: unknown): Locale {
  return value === en ? "en" : value === undefined ? locale : "ar";
}

function legacyBody(entry: EditorialEntry, locale: Locale): { md?: string; blocks?: Block[]; lang: Locale } {
  const other: Locale = locale === "ar" ? "en" : "ar";
  const of = (l: Locale) => l === "ar"
    ? { md: entry.markdownAr, blocks: entry.contentAr }
    : { md: entry.markdownEn, blocks: entry.contentEn };
  const asBody = (blocks: Block[], lang: Locale) => {
    const md = pastedMarkdown(blocks);
    return md ? { md, lang } : { blocks, lang };
  };
  for (const lang of [locale, other]) {
    const { md, blocks } = of(lang);
    if (md && hasText(md)) return { md, lang };
    if (blocks?.length) return asBody(blocks as Block[], lang);
  }
  return { blocks: [], lang: locale };
}

/** Body text of an entry written without sections, without its block headings. */
export function legacyText(entry: EditorialEntry, locale: Locale) {
  const { md, blocks = [] } = legacyBody(entry, locale);
  return md ?? blockText(blocks.filter(({ type }) => type !== "heading"));
}

function readMinutes(text: string) {
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
}

function readTimeLabel(minutes: number, locale: Locale) {
  if (locale === "en") return `${minutes} min read`;
  const n = new Intl.NumberFormat("ar-EG").format(minutes);
  if (minutes === 1) return "قراءة في دقيقة";
  if (minutes === 2) return "قراءة في دقيقتين";
  return `قراءة في ${n} ${minutes <= 10 ? "دقائق" : "دقيقة"}`;
}

export function EditorialContent({ entry, locale, kind, comments }: Props) {
  const title = locale === "ar" ? entry.titleAr : entry.titleEn;
  const sections = entry.sections ?? [];
  const legacy = sections.length ? undefined : legacyBody(entry, locale);

  const blogSections = sections.map((section) => ({
    section,
    id: `section-${section.__component.slice("editorial.".length)}-${section.id}`,
    title: kind === "blog" && section.__component !== "editorial.products"
      ? pick(locale, section.headingEn, section.headingAr, hasText)
      : undefined,
  }));
  const contents = entry.showTableOfContents && blogSections.filter(({ title }) => title);
  const lead = blogSections[0];
  const contentsAfterLead = lead?.section.__component === "editorial.markdown" && !lead.title &&
    pick(locale, lead.section.bodyEn, lead.section.bodyAr, hasText);
  const contentsNav = contents && contents.length > 1 && (
    <details className="mx-auto my-8 max-w-[68ch] rounded-xl border border-wax-line px-5">
      <summary className="focus-ring min-h-11 cursor-pointer rounded py-3 font-display text-sm font-semibold">
        {locale === "ar" ? "محتويات المقال" : "In this article"}
      </summary>
      <nav aria-label={locale === "ar" ? "محتويات المقال" : "Article contents"} className="border-t border-wax-line pb-3">
        <ul>
          {contents.map(({ id, title }) => (
            <li key={id}><TextLink href={`#${id}`} className="inline-flex min-h-11 items-center wrap-anywhere">{title}</TextLink></li>
          ))}
        </ul>
      </nav>
    </details>
  );
  const readingText = legacy
    ? legacy.md ?? blockText(legacy.blocks ?? [])
    : blogSections.map(({ section }) => {
      if (section.__component === "editorial.markdown") return pick(locale, section.bodyEn, section.bodyAr, hasText);
      if (section.__component !== "editorial.products") return blogSectionText(section, locale);
    }).join(" ");
  const published = kind === "blog" && entry.publishedAt ? new Date(entry.publishedAt) : undefined;

  return (
    <div
      data-blog-article={kind === "blog" ? "" : undefined}
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="mx-auto max-w-360 px-gutter py-12 text-foreground selection:bg-signature-lime-300 selection:text-primary-700 sm:py-20"
    >
      <article>
        {/* Pages use the body's text size here: `ch` depends on it, and both must be equally wide to line up. */}
        <header
          className={`mx-auto mb-12 max-w-[68ch] border-b border-wax-line pb-8 sm:mb-14 sm:pb-10 ${kind === "blog" ? "lg:max-w-5xl" : "text-lg"}`}
        >
          <h1
            className={`font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.02] font-bold tracking-[-0.03em] text-balance wrap-anywhere ${kind === "blog" ? "lg:text-5xl lg:leading-[1.12] lg:rtl:leading-[1.2] lg:rtl:tracking-normal" : ""}`}
          >
            {title}
          </h1>
          {kind === "blog" && (
            <TextLink
              href={blogPath(entry.slug, locale === "ar" ? "en" : "ar")}
              hrefLang={locale === "ar" ? "en" : "ar"}
              lang={locale === "ar" ? "en" : "ar"}
              className="mt-3 inline-flex min-h-11 items-center"
            >
              {locale === "ar" ? "Read in English" : "اقرأ بالعربية"}
            </TextLink>
          )}
          {published && (
            <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-sm font-semibold text-muted-foreground tabular-nums">
              <time dateTime={entry.publishedAt!}>
                {new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
                  dateStyle: "long",
                  timeZone: "Africa/Cairo",
                }).format(published)}
              </time>
              <span aria-hidden="true" className="size-1 rounded-full bg-current" />
              <span>{readTimeLabel(readMinutes(readingText), locale)}</span>
            </p>
          )}
        </header>

        {!contentsAfterLead && contentsNav}

        {legacy ? (
          <div lang={legacy.lang} dir={legacy.lang === "ar" ? "rtl" : "ltr"} className={`mx-auto max-w-[68ch] ${proseClassName}`}>
            {legacy.md ? <EditorialMarkdown>{legacy.md}</EditorialMarkdown> : legacy.blocks?.map((b, i) => renderBlock(b, String(i)))}
          </div>
        ) : (
          blogSections.map(({ section, id, title }, index) => {
            if (section.__component === "editorial.markdown") {
              const body = pick(locale, section.bodyEn, section.bodyAr, hasText);
              const lang = sourceLocale(locale, body, section.bodyEn);
              return (body || title) ? (
                <div key={id} className="mx-auto max-w-[68ch] not-first:mt-6">
                  {title && <h2 id={id} className={`mb-5 scroll-mt-24 ${editorialHeading}`}>{title}</h2>}
                  <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={proseClassName}>
                    {body && <EditorialMarkdown>{body}</EditorialMarkdown>}
                  </div>
                  {index === 0 && contentsAfterLead && contentsNav}
                </div>
              ) : null;
            }
            if (section.__component !== "editorial.products") {
              return kind === "blog" && <BlogSectionContent key={id} section={section} locale={locale} id={id} title={title} />;
            }
            const ids = (section.products ?? []).map((p) => p.medusaId);
            return ids.length ? (
              <Suspense key={`products-${section.id}`} fallback={<ProductRailFallback />}>
                <ProductRail
                  heading={pick(locale, section.headingEn, section.headingAr, hasText)}
                  medusaIds={ids}
                  locale={locale}
                />
              </Suspense>
            ) : null;
          })
        )}
        {kind === "blog" && <BlogShare path={blogPath(entry.slug, locale)} title={title} locale={locale} />}
      </article>
      {comments}
    </div>
  );
}
