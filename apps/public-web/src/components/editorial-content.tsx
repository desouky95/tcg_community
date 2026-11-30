import { createElement, type ReactNode } from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import type { EditorialEntry } from "../lib/cms/editorial.server";

type Props = { entry: EditorialEntry; locale: "en" | "ar" };
type Block = {
  type: string;
  text?: string;
  level?: number;
  format?: string;
  url?: string;
  children?: Block[];
  image?: { url: string; alternativeText?: string | null; width?: number; height?: number };
};

function safeHref(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function safeImage(value: string) {
  try {
    const url = new URL(value, process.env.NEXT_PUBLIC_STRAPI_API_URL || "http://localhost:1337");
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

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

export function EditorialContent({ entry, locale }: Props) {
  const title = locale === "ar" ? entry.titleAr : entry.titleEn;
  const markdown = locale === "ar" ? entry.markdownAr : entry.markdownEn;
  const content = (locale === "ar" ? entry.contentAr : entry.contentEn) ??
    (locale === "ar" ? entry.contentEn : entry.contentAr) ?? [];

  return (
    <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="mx-auto max-w-360 px-gutter py-12 text-foreground sm:py-20">
      <article className="mx-auto max-w-[75ch]">
        <h1 className="mb-10 border-b border-wax-line pb-8 font-display text-4xl font-bold leading-tight sm:text-6xl">{title}</h1>
        <div className="space-y-5 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_blockquote]:border-s-2 [&_blockquote]:border-wax-line [&_blockquote]:ps-5 [&_h2]:pt-6 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:font-semibold [&_h3]:pt-4 [&_h3]:text-2xl [&_h3]:font-semibold [&_img]:h-auto [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:ps-5 [&_pre]:overflow-x-auto [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:ps-5">
          {markdown?.trim() ? (
            <ReactMarkdown
              skipHtml
              components={{ h1: ({ children }) => <h2>{children}</h2> }}
              urlTransform={(url, key) =>
                key === "src" && url.startsWith("/uploads/")
                  ? safeImage(url)
                  : defaultUrlTransform(url)
              }
            >
              {markdown}
            </ReactMarkdown>
          ) : (
            content.map((block, index) => renderBlock(block as Block, String(index)))
          )}
        </div>
      </article>
    </div>
  );
}
