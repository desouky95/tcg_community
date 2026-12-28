"use client";

import { Menu, Search, UserRound, X } from "lucide-react";
import React, {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { cn } from "../../../lib/cn";
import { Button } from "../../primitives/button";
import { IconButton } from "../../primitives/icon-button";
import { Dialog } from "../../radix/dialog";
import type { LinkComponent } from "../../patterns";
import { flushSync } from "react-dom";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { MobileTab, MobileTabBar } from "../mobile-tab-bar";
import { AnimatedBrandLogo } from "../../primitives/brand-logo";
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
  /** false: header scrolls away with the page (no hide-on-scroll); in tab-bar mode phones still pin it. */
  sticky?: boolean;
  /**
   * The phone tab bar's tabs (`MobileTab`s).
   * When set, phone headers fold search behind an icon and account moves to the tab bar.
   */
  tabs?: React.ReactNode;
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
  tabs,
  ...props
}: PublicHeaderProps) {
  const Link = NextLink;
  const pathname = usePathname() ?? currentPath;
  const [menuOpen, setMenuOpen] = useState(false);
  // Checkout keeps the full screen for the form; no tab bar there.
  const tabBar = tabs !== undefined && !pathname.startsWith("/checkout");
  // Phones in tab-bar mode fold search behind an icon until asked for.
  const compactSearch = tabs !== undefined && !!search;
  const [searchOpen, setSearchOpen] = useState(false);
  const searchId = useId();
  const searchBox = useRef<HTMLDivElement>(null);
  const searchToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setSearchOpen(false), [pathname]);
  useEffect(() => {
    if (!searchOpen) return;
    // A press outside the row (and its own toggle, which handles itself) folds search away.
    const dismiss = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!searchBox.current?.contains(target) && !searchToggle.current?.contains(target)) setSearchOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [searchOpen]);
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
  // Tab-bar phones pin the header and hide it on scroll down, so cart, search and menu stay one flick away.
  const phonePinned = tabs !== undefined;
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    if (!phonePinned) return;
    const query = window.matchMedia("(max-width: 47.99rem)");
    const sync = () => setPhone(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, [phonePinned]);
  const pinned = sticky || (phonePinned && phone);
  const headerRef = useRef<HTMLElement>(null);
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
  // Never hide while the menu or search is in use.
  const isHidden = pinned && hidden && !menuOpen && !searchOpen;
  useEffect(() => {
    // Lets sticky page elements below the header follow it (`in-data-header-hidden:`).
    document.documentElement.toggleAttribute("data-header-hidden", isHidden);
    return () => document.documentElement.removeAttribute("data-header-hidden");
  }, [isHidden]);
  useEffect(() => {
    // --header-h: how much of the viewport top the header covers (0 when hidden or scrolling away).
    // Feeds scroll-padding and sticky offsets, so anchors and focused fields never land beneath it.
    const root = document.documentElement;
    const header = headerRef.current;
    if (!pinned || isHidden || !header) {
      root.style.setProperty("--header-h", "0px");
      return;
    }
    const observer = new ResizeObserver(() => root.style.setProperty("--header-h", `${header.offsetHeight}px`));
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.setProperty("--header-h", "0px");
    };
  }, [pinned, isHidden]);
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
    <>
    <header
      {...props}
      ref={headerRef}
      dir={navigation?.dir ?? props.dir}
      lang={navigation ? (navigation.dir === "rtl" ? "ar" : "en") : props.lang}
      data-hidden={isHidden || undefined}
      className={cn(
        sticky ? "sticky top-0" : cn("relative", phonePinned && "max-md:sticky max-md:top-0"),
        "z-50 mx-auto flex min-h-20 items-center justify-between gap-4 border-b border-wax-line bg-background px-4 text-foreground sm:px-8",
        "transition-[translate,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:transition-none",
        // Keyboard users tabbing into a hidden header bring it back.
        "data-hidden:not-focus-within:-translate-y-full data-hidden:duration-300 data-hidden:ease-[cubic-bezier(0.7,0,0.84,0)]",
        pinned && scrolled && "shadow-[0_8px_24px_-16px_rgb(16_27_45/0.35)] dark:shadow-[0_8px_24px_-16px_rgb(2_6_14/0.7)]",
        navigation && "lg:flex-wrap lg:gap-y-0 lg:px-6",
        // Phones stack search under the brand row; from md the search joins it so tablets and landscape phones get one row.
        search &&
          "grid grid-cols-[1fr_auto] gap-y-0 md:grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_17rem_auto] lg:[&>nav]:col-span-full",
        // Folded search: size rows to content so the brand row keeps its place while search opens.
        compactSearch && "max-md:min-h-0",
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
                  className="focus-ring py-3 font-display font-semibold hover:text-accent-600 aria-[current=page]:text-accent-600 aria-[current=page]:underline"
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
        <div
          ref={searchBox}
          id={searchId}
          onKeyDown={(event) => {
            // The search form claims Escape first to close its open results.
            if (compactSearch && event.key === "Escape" && !event.defaultPrevented) {
              setSearchOpen(false);
              searchToggle.current?.focus();
            }
          }}
          className={cn(
            "col-span-full row-start-2 min-w-0 pb-3 md:col-span-1 md:col-start-2 md:row-start-1 md:w-full md:max-w-sm md:justify-self-end md:pb-0 lg:max-w-none",
            // Phones grow the row open from zero height; invisible keeps it out of tab order while closed.
            compactSearch &&
              "max-md:grid max-md:transition-[grid-template-rows,padding,opacity,translate] max-md:duration-300 max-md:ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
            compactSearch &&
              (searchOpen
                ? "max-md:grid-rows-[1fr]"
                : // Only closing delays visibility, so opening can focus the field at once.
                  "max-md:transition-[grid-template-rows,padding,opacity,visibility,translate] max-md:invisible max-md:-translate-y-1 max-md:grid-rows-[0fr] max-md:pb-0 max-md:opacity-0"),
          )}
        >
          <div
            className={cn(
              "min-h-0",
              // The field sweeps out from the search button's edge as the row grows; the open clip
              // reaches far below so the results panel is never cut, and overflow frees it once settled.
              // overflow-clip (not hidden) so nothing can scroll the box while it is clipped.
              compactSearch &&
                (searchOpen
                  ? "max-md:[clip-path:inset(0_0_-100vh_0_round_0.5rem)] max-md:[transition:clip-path_450ms_cubic-bezier(0.16,1,0.3,1),overflow_0s_300ms_allow-discrete]"
                  : "max-md:overflow-clip max-md:[clip-path:inset(0_0_0_78%_round_0.5rem)] max-md:[transition:clip-path_220ms_cubic-bezier(0.7,0,0.84,0)] rtl:max-md:[clip-path:inset(0_78%_0_0_round_0.5rem)]"),
              compactSearch && "motion-reduce:transition-none",
            )}
          >
            {search}
          </div>
        </div>
      )}
      <div
        className={cn(
          // Phones get a 64px brand row of four 44px icons (search, theme, cart, menu in tab-bar mode), which fits beside the logo down to 320px.
          "flex items-center gap-2 sm:gap-3",
          navigation && "lg:min-h-21",
          search &&
            "col-start-2 row-start-1 min-h-16 justify-self-end sm:min-h-20 md:col-start-3",
        )}
      >
        {compactSearch && (
          <IconButton
            ref={searchToggle}
            variant="ghost"
            aria-label={labels?.search ?? "Search products"}
            aria-expanded={searchOpen}
            aria-controls={searchId}
            className="md:hidden"
            onClick={() => {
              // Commit synchronously so focus lands inside the tap; iOS only raises the keyboard then.
              flushSync(() => setSearchOpen((open) => !open));
              // preventScroll: focusing must not scroll the still-growing row, or the field jumps.
              if (!searchOpen) searchBox.current?.querySelector("input")?.focus({ preventScroll: true });
            }}
          >
            {/* Magnifier turns into the close mark: both glyphs share one cell and trade places. */}
            <span className="grid place-items-center [&>svg]:col-start-1 [&>svg]:row-start-1 [&>svg]:size-5 [&>svg]:transition-[opacity,rotate,scale] [&>svg]:duration-300 [&>svg]:ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:[&>svg]:transition-none">
              <Search aria-hidden="true" className={cn(searchOpen && "scale-50 -rotate-90 opacity-0")} />
              <X aria-hidden="true" className={cn(!searchOpen && "scale-50 rotate-90 opacity-0")} />
            </span>
          </IconButton>
        )}
        {cartAction}
        {!authenticated && (
          <>
            {/* On phones sign-in joins the icon row; the labelled button needs sm width. */}
            <Link
              href="/login"
              aria-label={labels?.signIn ?? "Sign in"}
              className={cn("focus-ring grid size-11 place-items-center rounded-md text-brand-ink sm:hidden", tabBar && "max-md:hidden")}
            >
              <UserRound aria-hidden="true" className="size-5" />
            </Link>
            <Button
              asChild
              size="sm"
              tone="primary"
              className={cn("hidden whitespace-nowrap sm:inline-flex", tabBar && "max-md:hidden")}
            >
              <Link href="/login">{labels?.signIn ?? "Sign in"}</Link>
            </Button>
          </>
        )}
        {authenticated &&
          storeNavigation &&
          // Phones with a tab bar reach the account from its Account tab.
          <span className={cn("contents", tabBar && "max-md:hidden")}>{accountAction ?? (
            <Link
              href="/account"
              aria-label={labels?.account ?? "Your account"}
              className="focus-ring inline-flex size-11 items-center justify-center rounded-md bg-wax-navy text-wax-paper"
            >
              <UserRound aria-hidden="true" className="size-5" />
            </Link>
          )}</span>}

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
                          "focus-ring flex items-center border-b border-wax-line font-display font-semibold aria-[current=page]:text-accent-600",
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
    {tabBar && (
      <MobileTabBar label={labels?.tabs ?? "Quick navigation"} dir={navigation?.dir}>
        {tabs}
      </MobileTabBar>
    )}
    </>
  );
}
