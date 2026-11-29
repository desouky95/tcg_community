"use client";

import { Menu, UserRound, X } from "lucide-react";
import React, {
  Fragment,
  useEffect,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { cn } from "../../../lib/cn";
import { Button } from "../../primitives/button";
import { IconButton } from "../../primitives/icon-button";
import { Dialog } from "../../radix/dialog";
import type { LinkComponent } from "../../patterns";
import NextLink from "next/link";
import { AnimatedBrandLogo } from "../../primitives";
import {
  ShopMenu,
  MobileShopCategories,
  type ShopCategory,
} from "../shop-menu";
import {
  DesktopStorefrontNavigation,
  MobileStorefrontNavigation,
  type StorefrontNavigation,
} from "../storefront-navigation";
export type PublicNavItem = { href: string; label: string; flag?: string };
export const publicLinks: readonly PublicNavItem[] = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/checklists", label: "Catalogue" },
  { href: "/collector-disk", label: "Collector Disk", flag: "collectorDisk" },
];
export type PublicHeaderProps = ComponentPropsWithoutRef<"header"> & {
  Link?: LinkComponent;
  currentPath?: string;
  authenticated?: boolean;
  links?: readonly PublicNavItem[];
  applink?: string;
  isNext?: boolean;
  config?: Record<string, boolean>;
  storeNavigation?: boolean;
  categories?: ShopCategory[];
  navigation?: StorefrontNavigation;
  cartAction?: React.ReactNode;
  accountAction?: React.ReactNode;
};

export function PublicHeader({
  currentPath = "",
  authenticated = false,
  links = publicLinks,
  className,
  applink,
  isNext = false,
  config = {},
  storeNavigation = false,
  categories = [],
  navigation,
  cartAction,
  accountAction,
  ...props
}: PublicHeaderProps) {
  const Link = NextLink;
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen || !navigation) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [menuOpen, navigation]);
  const labels = navigation?.labels;
  const isActive = (path: string) =>
    currentPath === path ||
    (path !== "/" && currentPath.startsWith(`${path}/`));
  const actionHref = storeNavigation
    ? "/shop"
    : authenticated
      ? applink || ""
      : "/signup";
  const actionLabel = storeNavigation
    ? labels?.shop ?? "Shop now"
    : authenticated
      ? "Collector desk"
      : "Get started";
  return (
    <header
      {...props}
      dir={navigation?.dir ?? props.dir}
      lang={navigation ? (navigation.dir === "rtl" ? "ar" : "en") : props.lang}
      className={cn(
        "sticky top-0 z-40 mx-auto flex min-h-20   items-center justify-between gap-4 border-b border-wax-line bg-background px-4 text-foreground sm:px-8",
        navigation && "lg:flex-wrap lg:gap-y-0 lg:px-6",
        className,
      )}
    >
      <Link
        href="/"
        className={cn("focus-ring flex shrink-0 items-center", navigation && "lg:ps-2.5 xl:ps-3.5")}
        aria-label={labels?.home ?? "Next Pull home"}
      >
        <div className="w-20">
          <AnimatedBrandLogo />
        </div>
      </Link>
      {!navigation && <nav
        className="ms-auto hidden items-center gap-6 self-stretch lg:flex"
        aria-label="Primary navigation"
      >
        {links.map(({ href, label, flag }) => (
          <Fragment key={href}>
            {(flag === undefined || (!!flag && config[flag])) &&
              (href === "/shop" && storeNavigation ? (
                <ShopMenu categories={categories} />
              ) : (
                <Link
                  key={href}
                  href={href}
                  className="focus-ring py-3 font-display font-semibold hover:text-accent-500 aria-[current=page]:text-accent-500 aria-[current=page]:underline"
                  aria-current={isActive(href) ? "page" : undefined}
                >
                  {label}
                </Link>
              ))}
          </Fragment>
        ))}
      </nav>}
      <div className={cn("flex items-center gap-3", navigation && "lg:min-h-21")}>
        {cartAction}
        {!authenticated && (
          <Button asChild size="sm" tone="primary">
            <Link href="/login">{labels?.signIn ?? "Sign in"}</Link>
          </Button>
        )}
        {authenticated &&
          storeNavigation &&
          (accountAction ?? (
            <Link
              href="/account"
              aria-label={labels?.account ?? "Your account"}
              className="focus-ring hidden size-11 items-center justify-center rounded-md bg-wax-navy text-wax-paper sm:inline-flex"
            >
              <UserRound aria-hidden="true" className="size-5" />
            </Link>
          ))}

        <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <Dialog.Trigger asChild>
            <IconButton
              variant="outline"
              aria-label={labels?.open ?? "Open menu"}
              className="lg:hidden"
            >
              <Menu aria-hidden="true" className="size-5" />
            </IconButton>
          </Dialog.Trigger>
          <Dialog.Content
            placement="end"
            className="p-5"
            dir={navigation?.dir}
            lang={navigation ? (navigation.dir === "rtl" ? "ar" : "en") : undefined}
            aria-describedby={undefined}
          >
            <Dialog.Title className="font-display text-2xl">
              {labels?.title ?? "Navigation"}
            </Dialog.Title>
            <Dialog.Close asChild>
              <IconButton
                variant="ghost"
                aria-label={labels?.close ?? "Close menu"}
                className="absolute end-3 top-3"
              >
                <X aria-hidden="true" className="size-5" />
              </IconButton>
            </Dialog.Close>
            <nav className="mt-8 grid gap-2" aria-label={labels?.mobile ?? "Mobile navigation"}>
              {navigation && (
                <MobileStorefrontNavigation navigation={navigation} onNavigate={() => setMenuOpen(false)} />
              )}
              {links.map(({ href, label }) =>
                href === "/shop" && storeNavigation ? (
                  <MobileShopCategories
                    key={href}
                    categories={categories}
                    onNavigate={() => setMenuOpen(false)}
                  />
                ) : (
                  <Link
                    key={href}
                    href={href}
                    className="focus-ring border-b border-wax-line py-4 font-display text-xl font-semibold aria-[current=page]:text-accent-500"
                    aria-current={isActive(href) ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {label}
                  </Link>
                ),
              )}
              {storeNavigation && authenticated && (
                <Link
                  href="/account"
                  className="focus-ring border-b border-wax-line py-4 font-display text-xl font-semibold"
                  onClick={() => setMenuOpen(false)}
                >
                  {labels?.account ?? "Your account"}
                </Link>
              )}
              {!authenticated && (
                <Link
                  href="/login"
                  className="focus-ring py-4 font-bold"
                  onClick={() => setMenuOpen(false)}
                >
                  {labels?.signIn ?? "Sign in"}
                </Link>
              )}
              <Button asChild>
                <Link href={actionHref} onClick={() => setMenuOpen(false)}>
                  {actionLabel}
                </Link>
              </Button>
            </nav>
          </Dialog.Content>
        </Dialog.Root>
      </div>
      {navigation && (
        <DesktopStorefrontNavigation navigation={navigation}>
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className="focus-ring inline-flex min-h-11 items-center whitespace-nowrap text-sm font-semibold hover:underline" aria-current={isActive(href) ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </DesktopStorefrontNavigation>
      )}
    </header>
  );
}
