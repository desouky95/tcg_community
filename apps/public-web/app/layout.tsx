import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { cacheLife } from "next/cache";
import {
  initServerI18next,
  getT,
  getResources,
  generateI18nStaticParams,
} from "next-i18next/server";
import { I18nProvider } from "next-i18next/client";
import i18nConfig from "../i18n.config";
import Providers from "./providers";
import { Metadata } from "next";
import { cookies } from "next/headers";
import { Manrope, Noto_Sans_Arabic, Sora } from "next/font/google";
import { Suspense, type CSSProperties } from "react";
import { PageAnimatePresence } from "@tcg/ui-web/next";
import "./globals.css";
import { sdk } from "#lib/clients/medusa";
import { RegionProvider } from "../src/providers/RegionProvider";
import { CookieNotice } from "../src/components/cookie-notice";
initServerI18next(i18nConfig);

// Self-hosted by next/font so no render-blocking Google Fonts stylesheet; Arabic loads only when used.
const manrope = Manrope({ subsets: ["latin"] });
const sora = Sora({ subsets: ["latin"] });
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], preload: false });
// Each face's metric fallback is local Arial, which has Arabic glyphs, so Noto Sans Arabic must come before any fallback.
function fontStack(latin: typeof manrope) {
  const [latinFace, latinFallback] = latin.style.fontFamily.split(", ");
  const [arabicFace, arabicFallback] = arabic.style.fontFamily.split(", ");
  return `${latinFace}, ${arabicFace}, ${latinFallback}, ${arabicFallback}, ui-sans-serif, system-ui, sans-serif`;
}
const fontVariables = {
  "--font-brand": fontStack(manrope),
  "--font-display": fontStack(sora),
  "--font-mono": fontStack(manrope),
} as CSSProperties;

/** Server-rendered so the notice paints with the page instead of after hydration. */
async function CookieNoticeGate() {
  const jar = await cookies();
  if (jar.has("cookie_notice")) return null;
  return (
    <CookieNotice
      initialLocale={jar.get("i18next")?.value === "ar" ? "ar" : "en"}
    />
  );
}

export const metadata: Metadata = {
  // Resolves relative canonical and Open Graph URLs; unset outside production.
  metadataBase: process.env.NEXT_PUBLIC_STOREFRONT_URL ? new URL(process.env.NEXT_PUBLIC_STOREFRONT_URL) : undefined,
  title: "Next Pull | Collect, trade, belong",
  description:
    "An Egypt-first home for collectors, checklists, and thoughtful trades.",
};
export async function generateStaticParams() {
  return generateI18nStaticParams();
}

async function I18nBoundary({ children }: { children: React.ReactNode }) {
  const { i18n } = await getT();
  const lng = i18n.resolvedLanguage || i18n.language || "en";
  const resources = getResources(i18n);

  if (process.env.NODE_ENV === "development") {
    await i18n.reloadResources();
  }

  return (
    <I18nProvider language={lng} resources={resources}>
      <Providers>{children}</Providers>
    </I18nProvider>
  );
}

async function listStoreRegions() {
  "use cache";
  cacheLife("hours");
  const { regions } = await sdk.store.region.list();
  return regions;
}

async function RegionsServerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { regions } = await sdk.store.region.list();

  return <RegionProvider regions={regions}>{children}</RegionProvider>;
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" style={fontVariables} suppressHydrationWarning>
      <head>
        {/* Pre-paint: saved choice wins, else follow the OS. Key matches ThemeToggle's themeStorageKey. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})()',
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var b=location.pathname.match(/^\\/blog\\/[^/]+\\/(en|ar)\\/?$/);if(b){document.documentElement.lang=b[1];return}var m=document.cookie.match(/(?:^|; )i18next=([^;]*)/);if(m){var l=decodeURIComponent(m[1]);if(l==="en"||l==="ar")document.documentElement.lang=l}}catch(e){}})()',
          }}
        />
      </head>
      <body>
        <Suspense
          fallback={
            <main aria-busy="true">
              <BrandLoader fullScreen label="Loading Next Pull…" />
            </main>
          }
        >
          <I18nBoundary>
            <RegionsServerProvider>{children}</RegionsServerProvider>
          </I18nBoundary>
        </Suspense>
        <Suspense fallback={null}>
          <CookieNoticeGate />
        </Suspense>
      </body>
    </html>
  );
}
