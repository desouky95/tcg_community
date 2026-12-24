"use client";

import { MobileTab } from "@tcg/ui-web/next";
import { Heart, House, LayoutGrid, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { useWishlist } from "./wishlist";

/** The phone tab bar's fixed tabs; wishlist count, account sign-in and active state stay live. */
export function StorefrontTabs({ arabic, authenticated }: { arabic: boolean; authenticated: boolean }) {
  const pathname = usePathname();
  const { items } = useWishlist();
  const under = (...paths: string[]) => paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  return (
    <>
      <MobileTab href="/" icon={<House aria-hidden="true" />} label={arabic ? "الرئيسية" : "Home"} active={pathname === "/"} />
      <MobileTab
        href="/shop"
        icon={<LayoutGrid aria-hidden="true" />}
        label={arabic ? "المتجر" : "Shop"}
        active={under("/shop", "/categories", "/collections")}
      />
      <MobileTab
        href="/wishlist"
        icon={<Heart aria-hidden="true" />}
        label={arabic ? "المفضلة" : "Wishlist"}
        badge={items.length}
        active={under("/wishlist")}
      />
      {authenticated ? (
        <MobileTab href="/account" icon={<UserRound aria-hidden="true" />} label={arabic ? "حسابي" : "Account"} active={under("/account")} />
      ) : (
        <MobileTab
          href="/login"
          icon={<UserRound aria-hidden="true" />}
          label={arabic ? "تسجيل الدخول" : "Sign in"}
          active={under("/login", "/signup")}
        />
      )}
    </>
  );
}
