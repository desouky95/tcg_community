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
  navigation?: StorefrontNavigation;
  cartAction?: React.ReactNode;
  accountAction?: React.ReactNode;
  search?: React.ReactNode;
  /** Replaces the animated brand logo, e.g. a seasonal variant. */
  logo?: React.ReactNode;
  /** false: header scrolls away with the page (no hide-on-scroll). */
  sticky?: boolean;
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
  navigation,
  cartAction,
  accountAction,
  search,
  logo,
  sticky = true,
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
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      setScrolled(y > 0);
      // Ignore small jitter (trackpads, iOS bounce) so the header doesn't flicker.
      if (Math.abs(y - last) < 8) return;
      setHidden(y > last && y > 120);
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  const isHidden = sticky && hidden && !menuOpen;
  useEffect(() => {
    // Lets sticky page elements below the header follow it (`in-data-header-hidden:`).
    document.documentElement.toggleAttribute("data-header-hidden", isHidden);
    return () => document.documentElement.removeAttribute("data-header-hidden");
  }, [isHidden]);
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
    ? (labels?.shop ?? "Shop now")
    : authenticated
      ? "Collector desk"
      : "Get started";
  return (
    <header
      {...props}
      dir={navigation?.dir ?? props.dir}
      lang={navigation ? (navigation.dir === "rtl" ? "ar" : "en") : props.lang}
      data-hidden={isHidden || undefined}
      className={cn(
        sticky ? "sticky top-0" : "relative",
        "z-50 mx-auto flex min-h-20 items-center justify-between gap-4 border-b border-wax-line bg-background px-4 text-foreground sm:px-8",
        "transition-[translate,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none",
        // Keyboard users tabbing into a hidden header bring it back.
        "data-hidden:not-focus-within:-translate-y-full data-hidden:duration-300 data-hidden:ease-[cubic-bezier(0.7,0,0.84,0)]",
        sticky && scrolled && "shadow-[0_8px_24px_-16px_rgb(16_27_45/0.35)]",
        navigation && "lg:flex-wrap lg:gap-y-0 lg:px-6",
        // Phones stack search under the brand row; from md the search joins it so tablets and landscape phones get one row.
        search &&
          "grid grid-cols-[1fr_auto] gap-y-0 md:grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_17rem_auto] lg:[&>nav]:col-span-full",
        className,
      )}
    >
      <Link
        href="/"
        className={cn(
          "focus-ring flex shrink-0 items-center",
          navigation && "lg:ps-2.5 xl:ps-3.5",
          search && "justify-self-start",
        )}
        aria-label={labels?.home ?? "Next Pull home"}
      >
        <div className="w-16 sm:w-20">
          {logo ?? <AnimatedBrandLogo />}
        </div>
      </Link>
      {!navigation && (
        <nav
          className="ms-auto hidden items-center gap-6 self-stretch lg:flex"
          aria-label="Primary navigation"
        >
          {links.map(({ href, label, flag }) => (
            <Fragment key={href}>
              {(flag === undefined || (!!flag && config[flag])) && (
                <Link
                  href={href}
                  className="focus-ring py-3 font-display font-semibold hover:text-accent-500 aria-[current=page]:text-accent-500 aria-[current=page]:underline"
                  aria-current={isActive(href) ? "page" : undefined}
                >
                  {label}
                </Link>
              )}
            </Fragment>
          ))}
        </nav>
      )}
      {search && (
        <div className="col-span-full row-start-2 min-w-0 pb-3 md:col-span-1 md:col-start-2 md:row-start-1 md:w-full md:max-w-sm md:justify-self-end md:pb-0 lg:max-w-none">
          {search}
        </div>
      )}
      <div
        className={cn(
          // Phones get a 64px brand row of four 44px icons, which fits beside the logo down to 320px.
          "flex items-center gap-2 sm:gap-3",
          navigation && "lg:min-h-21",
          search &&
            "col-start-2 row-start-1 min-h-16 justify-self-end sm:min-h-20 md:col-start-3",
        )}
      >
        {cartAction}
        {!authenticated && (
          <>
            {/* On phones sign-in joins the icon row; the labelled button needs sm width. */}
            <Link
              href="/login"
              aria-label={labels?.signIn ?? "Sign in"}
              className="focus-ring grid size-11 place-items-center rounded-md text-primary-500 sm:hidden"
            >
              <UserRound aria-hidden="true" className="size-5" />
            </Link>
            <Button
              asChild
              size="sm"
              tone="primary"
              className="hidden whitespace-nowrap sm:inline-flex"
            >
              <Link href="/login">{labels?.signIn ?? "Sign in"}</Link>
            </Button>
          </>
        )}
        {authenticated &&
          storeNavigation &&
          (accountAction ?? (
            <Link
              href="/account"
              aria-label={labels?.account ?? "Your account"}
              className="focus-ring inline-flex size-11 items-center justify-center rounded-md bg-wax-navy text-wax-paper"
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
            className="overflow-hidden border-y-0 border-e-0 motion-safe:transition-[translate] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:starting:translate-x-full rtl:motion-safe:starting:-translate-x-full"
            dir={navigation?.dir}
            lang={
              navigation ? (navigation.dir === "rtl" ? "ar" : "en") : undefined
            }
            aria-describedby={undefined}
          >
            <div className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-wax-line ps-5 pe-3">
              <Dialog.Title className="text-lg font-semibold">
                {labels?.title ?? "Navigation"}
              </Dialog.Title>
              <Dialog.Close asChild>
                <IconButton
                  variant="ghost"
                  aria-label={labels?.close ?? "Close menu"}
                >
                  <X aria-hidden="true" className="size-5" />
                </IconButton>
              </Dialog.Close>
            </div>
            <nav
              className="flex min-h-0 flex-1 flex-col"
              aria-label={labels?.mobile ?? "Mobile navigation"}
            >
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
                {navigation && (
                  <MobileStorefrontNavigation
                    navigation={navigation}
                    onNavigate={() => setMenuOpen(false)}
                  />
                )}
                <ul className={cn(navigation && "mt-6")}>
                  {links.map(({ href, label }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        className={cn(
                          "focus-ring flex items-center border-b border-wax-line font-display font-semibold aria-[current=page]:text-accent-500",
                          navigation
                            ? "min-h-12 text-base"
                            : "min-h-14 text-xl",
                        )}
                        aria-current={isActive(href) ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                  {storeNavigation && authenticated && (
                    <li>
                      <Link
                        href="/account"
                        className="focus-ring flex min-h-12 items-center border-b border-wax-line font-display text-base font-semibold"
                        onClick={() => setMenuOpen(false)}
                      >
                        {labels?.account ?? "Your account"}
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
              {/* Actions stay pinned to the thumb zone however long the menu grows. */}
              <div className="grid shrink-0 auto-cols-fr grid-flow-col gap-3 border-t border-wax-line p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                {!authenticated && (
                  <Button asChild variant="outline" tone="primary">
                    <Link href="/login" onClick={() => setMenuOpen(false)}>
                      {labels?.signIn ?? "Sign in"}
                    </Link>
                  </Button>
                )}
                <Button asChild>
                  <Link href={actionHref} onClick={() => setMenuOpen(false)}>
                    {actionLabel}
                  </Link>
                </Button>
              </div>
            </nav>
          </Dialog.Content>
        </Dialog.Root>
      </div>
      {navigation && (
        <DesktopStorefrontNavigation navigation={navigation}>
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="focus-ring inline-flex min-h-11 items-center whitespace-nowrap text-sm font-semibold hover:underline"
              aria-current={isActive(href) ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </DesktopStorefrontNavigation>
      )}
    </header>
  );
}
