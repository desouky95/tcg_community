export type BlogLocale = "en" | "ar";

export function blogPath(slug: string, locale: BlogLocale) {
  return `/blog/${encodeURIComponent(slug)}/${locale}`;
}

export function blogOrigin() {
  return process.env.NEXT_PUBLIC_STOREFRONT_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : undefined);
}
