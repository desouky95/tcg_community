import { FooterLegalLinks, FooterNavigation, FooterOrderHelp, FooterSocialLinks } from "../../src/components/footer-navigation";
import { StorefrontSearch } from "../../src/components/storefront-search";
import { CommerceRoute } from "../../src/components/commerce-route";
import { PublicShell } from "@tcg/ui-web/next";
import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { SeasonalBanner } from "@tcg/ui-web/components/patterns/seasonal-banner";
import { ThemeToggle } from "@tcg/ui-web/components/patterns/theme-toggle";
import { WhatsAppButton } from "@tcg/ui-web/components/patterns/whatsapp-button";
import { cookies } from "next/headers";
import { cacheLife, io } from "next/cache";
import { Suspense } from "react";
import { SharedPageTransition } from "./shared-page-transition";
import { createServerApiClient } from "../../src/lib/clients/adonis.server";
import { getPageTransition, getSeasonalTheme, getStrapiURL, mediaURL } from "#lib/cms/homepage.server";
import { CartButton } from "../../src/providers/CartProvider";
import { WishlistLink } from "../../src/components/wishlist";
import { StorefrontTabs } from "../../src/components/storefront-tabs";
import { getEditorialEntry } from "../../src/lib/cms/editorial.server";
import { getStorefrontNavigation } from "../../src/lib/catalog/storefront-navigation.server";
import type { APIResponse, User } from "@tcg/api-contracts";
import { StorefrontAccountMenu } from "../../src/components/storefront-account-menu";
import { sdk } from "../../src/lib/clients/medusa";

async function getPublicConfig() {
  "use cache";
  cacheLife("hours");
  return (await createServerApiClient().getConfig()).data;
}

type SupportContact = {
  phone: string | null;
  email: string | null;
  social?: Record<"facebook" | "instagram" | "tiktok" | "youtube" | "x", string | null>;
};

async function getSupportContact(): Promise<SupportContact> {
  "use cache";
  cacheLife("hours");
  try {
    return await sdk.client.fetch<SupportContact>("/store/support-contact");
  } catch {
    // Support is optional; the footer omits it when Medusa is unavailable.
    return { phone: null, email: null };
  }
}

type SeasonalTheme = Awaited<ReturnType<typeof getSeasonalTheme>>;
type LogoMedia = NonNullable<NonNullable<SeasonalTheme>["logo"]>;

const logoImage = (media: LogoMedia, className: string) => (
  // The header link already names the destination, so the logo image is decorative.
  <img src={mediaURL(media)} width={media.width ?? undefined} height={media.height ?? undefined} alt="" className={className} />
);

// Holiday logo from the published Seasonal Theme; the dark variant falls back to the light one.
function seasonalLogo(theme: SeasonalTheme) {
  const light = theme?.logo;
  if (!light) return undefined;
  const dark = theme.logo_dark ?? light;
  return (
    <>
      {logoImage(light, "h-auto w-full dark:hidden")}
      {logoImage(dark, "hidden h-auto w-full dark:block")}
    </>
  );
}

type ShellProps = {
  authenticated: boolean;
  username?: string;
  applink?: string;
  config: Awaited<ReturnType<typeof getPublicConfig>>;
  navigation: Awaited<ReturnType<typeof getStorefrontNavigation>>;
  support: SupportContact;
  about: boolean;
  images: string[];
  logo?: React.ReactNode;
  children: React.ReactNode;
};

function SharedShell({
  authenticated,
  username,
  applink,
  config,
  navigation,
  support,
  about,
  images,
  logo,
  children,
}: ShellProps) {
  const { links, ...menu } = navigation;
  const locale = navigation.dir === "rtl" ? "ar" : "en";
  const ar = locale === "ar";
  return (
    <PublicShell
      authenticated={authenticated}
      applink={applink}
      isNext
      config={config}
      storeNavigation
      navigation={menu}
      cartAction={
        <>
          <ThemeToggle
            darkLabel={ar ? "التبديل إلى الوضع الداكن" : undefined}
            lightLabel={ar ? "التبديل إلى الوضع الفاتح" : undefined}
          />
          {/* Phones reach the wishlist from its tab. */}
          <span className="contents max-md:hidden">
            <WishlistLink />
          </span>
          <CartButton />
        </>
      }
      search={<StorefrontSearch arabic={navigation.dir === "rtl"} />}
      tabs={<StorefrontTabs arabic={ar} authenticated={authenticated} />}
      logo={logo}
      accountAction={
        authenticated ? (
          <StorefrontAccountMenu username={username} />
        ) : undefined
      }
      links={links}
      footerOrderHelp={<CommerceRoute commerce={<FooterOrderHelp locale={locale} />} />}
      footerNavigation={<FooterNavigation locale={locale} support={support} about={about} />}
      legalLinks={
        <CommerceRoute
          commerce={<FooterLegalLinks locale={locale} withoutOrderHelp />}
          other={<FooterLegalLinks locale={locale} />}
        />
      }
      footerSocialLinks={<FooterSocialLinks locale={locale} social={support.social} />}
    >
      <SharedPageTransition images={images}>{children}</SharedPageTransition>
      {support.phone ? (
        <WhatsAppButton
          phone={support.phone}
          title="Next Pull"
          // Keep mobile blog content and the add buttons on product grids clear; lift above the phone tab bar and the bottom docks.
          className="max-sm:[body:has([data-blog-article])_&]:hidden max-md:[body:has(#listing-products)_&]:hidden max-lg:[body:has([data-selection-dock])_&]:bottom-[calc(5.5rem+env(safe-area-inset-bottom))] max-md:[body:has([data-tab-bar])_&]:bottom-[calc(5rem+env(safe-area-inset-bottom))] max-lg:[body:has([data-cart-dock])_&]:bottom-[calc(5.5rem+env(safe-area-inset-bottom))] max-md:[body:has([data-tab-bar]):has([data-cart-dock])_&]:bottom-[calc(9.75rem+env(safe-area-inset-bottom))]"
          {...(locale === "ar" && {
            greeting: "أهلاً 👋 كيف نقدر نساعدك؟",
            placeholder: "اكتب رسالتك…",
            startLabel: "ابدأ المحادثة",
            label: "تواصل معنا عبر واتساب",
            closeLabel: "إغلاق",
          })}
        />
      ) : null}
    </PublicShell>
  );
}

async function AuthenticatedShell(props: Omit<ShellProps, "authenticated">) {
  const cookieStore = await cookies();
  let authenticated = false;
  let username: string | undefined;

  try {
    const { data } = await createServerApiClient().http.get<
      APIResponse<Pick<User, "username">>
    >("/auth/me", {
      headers: {
        Cookie: cookieStore.toString(),
      },
    });
    authenticated = true;
    username = data.data?.username;
  } catch {
    // A missing, expired, or invalid session renders the public header.
  }

  return (
    <SharedShell {...props} authenticated={authenticated} username={username} />
  );
}

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await io();
  const applink = process.env.NEXT_PUBLIC_APP_URL;
  const locale = (await cookies()).get("i18next")?.value === "ar" ? "ar" : "en";
  const [config, page_transition, navigation, support, seasonal, about] = await Promise.all([
    getPublicConfig(),
    getPageTransition(),
    getStorefrontNavigation(locale),
    getSupportContact(),
    getSeasonalTheme(),
    // The footer links to About us only while that CMS page is published.
    getEditorialEntry("page", "about-us").then(Boolean, () => false),
  ]);

  const images = (page_transition?.packs ?? []).map((_) => getStrapiURL(_.url));
  const logo = seasonalLogo(seasonal);

  return (
    <>
    {seasonal ? (
      <SeasonalBanner
        dir={locale === "ar" ? "rtl" : "ltr"}
        message={(locale === "ar" && seasonal.message_ar?.trim()) || seasonal.message}
      />
    ) : null}
    <Suspense
      fallback={
        <SharedShell
          applink={applink}
          authenticated={false}
          config={config}
          navigation={navigation}
          support={support}
          about={about}
          images={images}
          logo={logo}
        >
          <section
            className="mx-auto max-w-360 px-gutter py-section"
            aria-busy="true"
          >
            <BrandLoader className="min-h-[50vh]" label="Loading page…" />
          </section>
        </SharedShell>
      }
    >
      <AuthenticatedShell
        applink={applink}
        config={config}
        navigation={navigation}
          support={support}
        about={about}
        images={images}
        logo={logo}
      >
        {children}
      </AuthenticatedShell>
    </Suspense>
    </>
  );
}
