import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  return {
    // Product URLs with a query only add listing context for breadcrumbs; the clean URL is canonical.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/shop/*?"] },
    sitemap: origin ? new URL("/sitemap.xml", origin).toString() : undefined,
  };
}
