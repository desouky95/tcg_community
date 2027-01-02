import path from "node:path";
import { withStrapiTypes } from "strapi-typed-client/next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/is-bot";

import type { NextConfig } from "next";
import { legalFiles } from "./src/lib/legal/publication";
const nextConfig: NextConfig = {
  output: "standalone",
  // outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  outputFileTracingRoot: path.join(__dirname, "../../"),
  outputFileTracingIncludes: { "/*": ["../../docs/legal/policies/**/*.md"] },
  transpilePackages: [
    "@tcg/api-contracts",
    "@tcg/auth-client",
    "@tcg/design-tokens",
    "@tcg/ui-web",
    "@tcg/locale",
  ],
  logging: {
    fetches: {
      fullUrl: true,
      hmrRefreshes: true,
    },
    serverFunctions: true,
    incomingRequests: true,
  },
  cacheComponents: true,
  // Medusa and Strapi uploads live in DigitalOcean Spaces; next/image serves them resized as AVIF/WebP.
  // shortcut: any Spaces bucket is allowed, narrow to our bucket hosts if the optimizer gets abused.
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2_678_400,
    remotePatterns: [
      { protocol: "https", hostname: "**.digitaloceanspaces.com" },
      // Collector Disk card images, streamed by the AdonisJS API.
      { protocol: "https", hostname: "api.next-pull.com", pathname: "/api/v1/cards/*/image" },
    ],
  },
  // Policies live at the top level by name; a top-level dynamic route would answer every unknown URL with status 200.
  rewrites: async () => [{ source: `/:slug(${Object.keys(legalFiles).join("|")})`, destination: "/legal/:slug" }],
  // Another site must not frame the consent page and trick someone into agreeing.
  headers: async () => [
    { source: "/connect", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
  ],
  // Include Googlebot so canonical and hreflang arrive in the head for blog URLs.
  htmlLimitedBots: new RegExp(`Googlebot|${HTML_LIMITED_BOT_UA_RE.source}`, HTML_LIMITED_BOT_UA_RE.flags),
};

export default nextConfig;
