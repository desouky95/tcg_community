import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import type { EditorialEntry } from "../../lib/cms/editorial.server";
import type { BlogLocale } from "../../lib/cms/blog-path";
import { BlogMap } from "./blog-map";
import { EditorialMarkdown, proseClassName } from "./editorial-markdown";
import { safeHref, safeImage } from "./safe-url";

type Section = NonNullable<EditorialEntry["sections"]>[number];
type BlogSection = Exclude<Section, { __component: "editorial.products" | "editorial.markdown" }>;
type BlogMedia = NonNullable<EditorialEntry["cover"]>;
type Link = { href?: string | null; labelEn?: string | null; labelAr?: string | null };

function copy(locale: BlogLocale, en?: string | null, ar?: string | null) {
  return (locale === "ar" ? ar : en)?.trim();
}

function action(locale: BlogLocale, link?: Link | null) {
  const href = link?.href && safeHref(link.href);
  const label = copy(locale, link?.labelEn, link?.labelAr);
  return href && label ? { href, label } : undefined;
}

function imageProps(image: BlogMedia, sizes: string) {
  const sources = Object.values(image.formats ?? {});
  if (image.width) sources.push({ url: image.url, width: image.width });
  const variants = new Map<number, string>();
  for (const { url, width } of sources) {
    const src = safeImage(url);
    if (src) variants.set(width, src);
  }
  return {
    width: image.width ?? undefined,
    height: image.height ?? undefined,
    srcSet: variants.size > 1 ? Array.from(variants, ([width, src]) => `${src} ${width}w`).join(", ") : undefined,
    sizes: variants.size > 1 ? sizes : undefined,
  };
}

export function blogSectionText(section: BlogSection, locale: BlogLocale) {
  switch (section.__component) {
    case "editorial.cards":
      return (section.items ?? []).flatMap((item) => [
        copy(locale, item.titleEn, item.titleAr),
        copy(locale, item.subtitleEn, item.subtitleAr),
        copy(locale, item.highlightsEn, item.highlightsAr),
        copy(locale, item.addressEn, item.addressAr),
        copy(locale, item.bodyEn, item.bodyAr),
      ]).join(" ");
    case "editorial.faq":
      return (section.items ?? []).flatMap((item) => [
        copy(locale, item.questionEn, item.questionAr),
        copy(locale, item.answerEn, item.answerAr),
      ]).join(" ");
    case "editorial.gallery":
      return (section.items ?? []).map((item) => copy(locale, item.captionEn, item.captionAr)).join(" ");
    default:
      return copy(locale, section.bodyEn, section.bodyAr) ?? "";
  }
}

const sectionClass = "mx-auto mt-12 max-w-[68ch]";
export const editorialHeading = "font-display text-3xl leading-tight font-semibold tracking-tight text-balance wrap-anywhere";

export function BlogSectionContent({ section, locale, id, title }: {
  section: BlogSection;
  locale: BlogLocale;
  id: string;
  title?: string;
}) {
  const heading = title && <h2 id={id} className={`scroll-mt-24 ${editorialHeading}`}>{title}</h2>;
  switch (section.__component) {
    case "editorial.cards":
      return (
        <section className={sectionClass}>
          {heading}
          <ul className="mt-5 grid gap-4">
            {section.items?.map((item) => {
              const title = copy(locale, item.titleEn, item.titleAr);
              const body = copy(locale, item.bodyEn, item.bodyAr);
              const subtitle = copy(locale, item.subtitleEn, item.subtitleAr);
              const highlights = copy(locale, item.highlightsEn, item.highlightsAr)?.split("\n").map((line) => line.trim()).filter(Boolean);
              const highlightsLabelId = `${id}-highlights-${item.id}`;
              const address = copy(locale, item.addressEn, item.addressAr);
              const image = item.image;
              const src = image && safeImage(image.url);
              const query = item.mapQuery?.trim();
              const links = item.links?.flatMap((link) => action(locale, link) ?? []) ?? [];
              const mapLink = query ? links.find(({ href }) =>
                href.startsWith("https://maps.app.goo.gl/") || href.startsWith("https://www.google.com/maps/"),
              ) : undefined;
              const otherLinks = links.filter((link) => link !== mapLink);
              return title && (
                <li key={item.id} className="min-w-0 space-y-4 rounded-xl border border-wax-line bg-card p-5 sm:p-6">
                  <div className="flex min-w-0 items-center gap-4">
                    {image && src && (
                      <img src={src} {...imageProps(image, "72px")} alt={image.alternativeText ?? ""}
                        loading="lazy" className="size-[72px] shrink-0 rounded-lg border border-wax-line bg-background object-contain p-1" />
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl leading-tight font-semibold wrap-anywhere">{title}</h3>
                      {subtitle && <p className="mt-1 text-sm font-medium text-muted-foreground wrap-anywhere">{subtitle}</p>}
                    </div>
                  </div>
                  {body && <div className={proseClassName}><EditorialMarkdown>{body}</EditorialMarkdown></div>}
                  {highlights && highlights.length > 0 && (
                    <div className="space-y-2">
                      <p id={highlightsLabelId} className="text-sm font-semibold text-foreground">
                        {locale === "ar" ? "تدور على إيه؟" : "What to look for"}
                      </p>
                      <ul aria-labelledby={highlightsLabelId} className="flex flex-wrap gap-2">
                        {highlights.map((highlight, index) => (
                          <li key={index} className="max-w-full rounded-md bg-muted px-3 py-1 text-sm text-foreground wrap-anywhere">{highlight}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {address && <p className="text-sm font-medium text-muted-foreground wrap-anywhere">{address}</p>}
                  {otherLinks.length > 0 && (
                    <div className="flex flex-wrap gap-x-5">
                      {otherLinks.map(({ href, label }, index) => (
                        <TextLink key={index} href={href} className="inline-flex min-h-11 items-center wrap-anywhere">{label}</TextLink>
                      ))}
                    </div>
                  )}
                  {query && <BlogMap query={query} name={title} locale={locale} directionsHref={mapLink?.href} />}
                </li>
              );
            })}
          </ul>
        </section>
      );
    case "editorial.faq":
      return (
        <section className={sectionClass}>
          {heading}
          <div className="mt-4 divide-y divide-wax-line border-y border-wax-line">
            {section.items?.map((item) => {
              const question = copy(locale, item.questionEn, item.questionAr);
              const answer = copy(locale, item.answerEn, item.answerAr);
              return question && answer && (
                <details key={item.id}>
                  <summary className="focus-ring cursor-pointer rounded py-3 font-display font-semibold wrap-anywhere">{question}</summary>
                  <div className={`pb-4 ${proseClassName}`}><EditorialMarkdown>{answer}</EditorialMarkdown></div>
                </details>
              );
            })}
          </div>
        </section>
      );
    case "editorial.gallery":
      return (
        <section className={sectionClass}>
          {heading}
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {section.items?.map((item) => {
              const image = item.image;
              const src = image?.url && safeImage(image.url);
              const alt = copy(locale, item.altEn, item.altAr) ?? item.image?.alternativeText ?? "";
              const caption = copy(locale, item.captionEn, item.captionAr);
              return image && src && (
                <figure key={item.id}>
                  <img src={src} alt={alt} {...imageProps(image, "(min-width: 640px) 320px, calc(100vw - 40px)")}
                    loading="lazy" className="h-auto w-full rounded-xl object-contain" />
                  {caption && <figcaption className="mt-2 text-sm text-muted-foreground">{caption}</figcaption>}
                </figure>
              );
            })}
          </div>
        </section>
      );
    case "editorial.callout":
    case "editorial.cta": {
      const body = copy(locale, section.bodyEn, section.bodyAr);
      const link = section.__component === "editorial.cta" ? action(locale, section.link) : undefined;
      return (
        <section className={`${sectionClass} space-y-4 rounded-xl border border-wax-line bg-muted p-5 sm:p-7`}>
          {heading}
          {body && <div className={proseClassName}><EditorialMarkdown>{body}</EditorialMarkdown></div>}
          {link && <Button asChild><a href={link.href}>{link.label}</a></Button>}
        </section>
      );
    }
  }
}
