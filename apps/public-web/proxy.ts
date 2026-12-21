import { createProxy } from "next-i18next/proxy";
import i18nConfig from "./i18n.config";
import { NextRequest, NextResponse } from "next/server";
import type { APIResponse, User } from "@tcg/api-contracts";
import { authQuery } from "./src/lib/auth/auth-destination";
import { createServerApiClient } from "./src/lib/clients/adonis.server";
import { hasPublishedBlogPost } from "./src/lib/cms/editorial.server";
import { listingMissing, productHandle } from "./src/lib/catalog/product-handle.server";
import { previewCookie } from "./src/lib/catalog/product-preview.server";

const storePath = /^\/(?:$|(?:shop|categories|collections|checkout)(?:\/|$))/;

function blogNotFound(language: string | undefined) {
  const arabic = language === "ar";
  const title = arabic ? "المقال غير متاح" : "Article not found";
  const link = arabic ? "الرجوع إلى المدونة" : "Back to the blog";
  const locale = arabic ? "ar" : "en";
  const direction = arabic ? "rtl" : "ltr";
  return new NextResponse(`<!doctype html><html lang="${locale}" dir="${direction}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | Next Pull</title></head><body><main><h1>${title}</h1><a href="/blog">${link}</a></main></body></html>`, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Language": locale,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

/** Rewrites to a path no route matches, so Next.js renders app/not-found.tsx with status 404. */
function notFound(request: NextRequest) {
  return NextResponse.rewrite(new URL("/not-found/unmatched", request.url));
}

async function productResponse(request: NextRequest, identifier: string) {
  const handle = await productHandle(identifier);
  // Draft previews show products the store API hides.
  if (handle === null && !request.cookies.has(previewCookie)) return notFound(request);
  if (!handle || handle === identifier) return;
  const url = request.nextUrl.clone();
  url.pathname = `/shop/${handle}`;
  // Not stored, because an edited handle would leave browsers on a dead URL.
  return NextResponse.redirect(url, { status: 308, headers: { "Cache-Control": "no-store" } });
}

/** Redirect or 404 for a product, category or collection URL; undefined when the page should render. */
async function catalogueResponse(request: NextRequest) {
  // shortcut: percent-encoded handles skip the check and keep a 200 noindex page; decode them if such handles appear.
  const match = request.nextUrl.pathname.match(/^\/(shop|categories|collections)\/([^/%]+)$/);
  if (!match) return;
  const [, kind, handle] = match;
  // In-app navigations and prefetches need the product ID redirect but not the status.
  if (request.headers.get("sec-fetch-dest") === "empty" && !handle.startsWith("prod_")) return;
  if (kind === "shop") return productResponse(request, handle);
  return (await listingMissing(kind, handle)) ? notFound(request) : undefined;
}

export async function proxy(request: NextRequest) {
  if (request.method === "GET" || request.method === "HEAD") {
    const post = request.nextUrl.pathname.match(/^\/blog\/([^/]+)(?:\/([^/]+))?$/);
    if (post) {
      const [, encodedSlug, locale] = post;
      const preferredLocale = request.cookies.get("i18next")?.value;
      const responseLocale = locale === "en" || locale === "ar" ? locale : preferredLocale;
      if (locale && locale !== "en" && locale !== "ar") return blogNotFound(responseLocale);

      let slug: string;
      try {
        slug = decodeURIComponent(encodedSlug);
      } catch {
        return blogNotFound(responseLocale);
      }

      // Resolve missing posts before Next.js can commit a streamed 200 response.
      try {
        if (!(await hasPublishedBlogPost(slug))) return blogNotFound(responseLocale);
      } catch (error) {
        console.error("Unable to check the published blog slug", error);
        return new NextResponse("Blog temporarily unavailable", {
          status: 503,
          headers: { "Cache-Control": "no-store" },
        });
      }

      if (!locale) {
        const url = request.nextUrl.clone();
        url.pathname += preferredLocale === "ar" ? "/ar" : "/en";
        return NextResponse.redirect(url, { headers: { "Cache-Control": "private, no-store" } });
      }
      request.cookies.set("i18next", locale);
      return NextResponse.next({ request: { headers: request.headers } });
    }

    // Product ID URLs move to the canonical handle here, before Next.js can commit a streamed 200 response.
    // Unknown catalogue URLs get a real 404 for the same reason.
    const response = await catalogueResponse(request);
    if (response) return response;
  }

  if (
    request.nextUrl.pathname === "/marketplace" ||
    request.nextUrl.pathname.startsWith("/marketplace/")
  )
    return new NextResponse("Marketplace listings have been retired.", {
      status: 410,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });

  if (
    (request.method === "GET" || request.method === "HEAD") &&
    storePath.test(request.nextUrl.pathname) &&
    request.cookies.has("adonis-session")
  ) {
    const session = await createServerApiClient()
      .http.get<APIResponse<Pick<User, "emailVerified">>>("/auth/me", {
        headers: { cookie: request.cookies.toString() },
        maxRedirects: 0,
        timeout: 3000,
      })
      .catch(() => null);

    if (session?.data.data?.emailVerified === false) {
      const { pathname, search } = request.nextUrl;
      const url = new URL(
        `/verify-email?${authQuery("public", pathname + search)}`,
        request.url,
      );
      url.searchParams.set("from", "store");
      return NextResponse.redirect(url, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
  }

  console.log(
    JSON.stringify({
      type: "incoming_request",
      method: request.method,
      path: request.nextUrl.pathname,
      userAgent: request.headers.get("user-agent"),
    }),
  );

  return NextResponse.next();

  // return createProxy(i18nConfig);
}
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|assets|favicon.ico|sw.js|site.webmanifest).*)",
    "/marketplace/:path*",
  ],
};
