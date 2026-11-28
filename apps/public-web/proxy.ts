import { createProxy } from "next-i18next/proxy";
import i18nConfig from "./i18n.config";
import { NextRequest, NextResponse } from "next/server";
import type { APIResponse, User } from "@tcg/api-contracts";
import { authQuery } from "./src/lib/auth/auth-destination";
import { createServerApiClient } from "./src/lib/clients/adonis.server";

const storePath = /^\/(?:$|(?:shop|categories|collections|checkout)(?:\/|$))/;

export async function proxy(request: NextRequest) {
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
