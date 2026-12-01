import { FooterLegalLinks, FooterNavigation, FooterOrderHelp } from "../../src/components/footer-navigation";
import { StorefrontSearch } from "../../src/components/storefront-search";
import { PublicShell } from "@tcg/ui-web/next";
import { cookies } from "next/headers";
import { cacheLife, io } from "next/cache";
import { Suspense } from "react";
import { SharedPageTransition } from "./shared-page-transition";
import { createServerApiClient } from "../../src/lib/clients/adonis.server";
import { getPageTransition, getStrapiURL } from "#lib/cms/homepage.server";
import { CartButton } from "../../src/providers/CartProvider";
import { getStorefrontNavigation } from "../../src/lib/catalog/storefront-navigation.server";
import type { APIResponse, User } from "@tcg/api-contracts";
import { StorefrontAccountMenu } from "../../src/components/storefront-account-menu";

async function getPublicConfig() {
  "use cache";
  cacheLife("hours");
  return (await createServerApiClient().getConfig()).data;
}

type ShellProps = {
  authenticated: boolean;
  username?: string;
  applink?: string;
  config: Awaited<ReturnType<typeof getPublicConfig>>;
  navigation: Awaited<ReturnType<typeof getStorefrontNavigation>>;
  images: string[];
  children: React.ReactNode;
};

function SharedShell({
  authenticated,
  username,
  applink,
  config,
  navigation,
  images,
  children,
}: ShellProps) {
  const { links, ...menu } = navigation;
  const locale = navigation.dir === "rtl" ? "ar" : "en";
  return (
    <PublicShell
      authenticated={authenticated}
      applink={applink}
      isNext
      config={config}
      storeNavigation
      navigation={menu}
      cartAction={<CartButton />}
      search={<StorefrontSearch arabic={navigation.dir === "rtl"} />}
      accountAction={
        authenticated ? (
          <StorefrontAccountMenu username={username} />
        ) : undefined
      }
      links={links}
      footerOrderHelp={<FooterOrderHelp locale={locale} />}
      footerNavigation={<FooterNavigation locale={locale} />}
      legalLinks={<FooterLegalLinks locale={locale} />}
    >
      <SharedPageTransition images={images}>{children}</SharedPageTransition>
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
  const [config, page_transition, navigation] = await Promise.all([
    getPublicConfig(),
    getPageTransition(),
    getStorefrontNavigation(locale),
  ]);

  const images = (page_transition?.packs ?? []).map((_) => getStrapiURL(_.url));

  return (
    <Suspense
      fallback={
        <SharedShell
          applink={applink}
          authenticated={false}
          config={config}
          navigation={navigation}
          images={images}
        >
          <section
            className="mx-auto max-w-360 px-gutter py-section"
            aria-busy="true"
          >
            <p>Loading page…</p>
          </section>
        </SharedShell>
      }
    >
      <AuthenticatedShell
        applink={applink}
        config={config}
        navigation={navigation}
        images={images}
      >
        {children}
      </AuthenticatedShell>
    </Suspense>
  );
}
