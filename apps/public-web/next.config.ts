import path from "node:path";
import { withStrapiTypes } from "strapi-typed-client/next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/is-bot";

import type { NextConfig } from "next";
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
  // Include Googlebot so canonical and hreflang arrive in the head for blog URLs.
  htmlLimitedBots: new RegExp(`Googlebot|${HTML_LIMITED_BOT_UA_RE.source}`, HTML_LIMITED_BOT_UA_RE.flags),
};

export default nextConfig;
