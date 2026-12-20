import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const origin = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  return {
    // Product URLs with a query stay crawlable so Google follows listing links and reads their canonical.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: origin ? new URL("/sitemap.xml", origin).toString() : undefined,
  };
}
