import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../../../lib/cn";
import { PublicHeader, type PublicHeaderProps } from "../public-header";
import { PublicFooter } from "../../patterns/public-footer";

export type PublicShellProps = ComponentPropsWithoutRef<"div"> &
  Pick<
    PublicHeaderProps,
    | "currentPath"
    | "Link"
    | "links"
    | "authenticated"
    | "applink"
    | "isNext"
    | "config"
    | "storeNavigation"
    | "navigation"
    | "cartAction"
    | "accountAction"
    | "search"
    | "logo"
    | "tabs"
  > & {
    mainClassName?: string;
    legalLinks?: React.ReactNode;
    footerNavigation?: React.ReactNode;
    footerOrderHelp?: React.ReactNode;
    footerSocialLinks?: React.ReactNode;
  };

type ShellOwnProps = "children" | "className" | "mainClassName" | "legalLinks" | "footerNavigation" | "footerOrderHelp" | "footerSocialLinks";

// Splits the header's props from the outer div's; the header always renders in Next mode.
function splitHeaderProps({
  currentPath,
  Link,
  links,
  authenticated,
  applink,
  isNext: _isNext,
  config = {},
  storeNavigation = false,
  navigation,
  cartAction,
  accountAction,
  search,
  logo,
  tabs,
  ...div
}: Omit<PublicShellProps, ShellOwnProps>) {
  const header = { currentPath, Link, links, authenticated, applink, config, storeNavigation, navigation, cartAction, accountAction, search, logo, tabs };
  return { header, div };
}

export function PublicShell({
  children,
  className,
  mainClassName,
  legalLinks,
  footerNavigation,
  footerOrderHelp,
  footerSocialLinks,
  ...rest
}: PublicShellProps) {
  const { header, div } = splitHeaderProps(rest);
  return (
    <div
      {...div}
      className={cn(
        "wax-page flex min-h-dvh flex-col bg-background font-brand text-foreground",
        // Keeps the footer clear of the fixed phone tab bar.
        "max-md:has-[[data-tab-bar]]:pb-[calc(4rem+env(safe-area-inset-bottom))]",
        // And of the add-to-cart bar, which stacks above the tab bar on phones.
        "max-lg:has-[[data-cart-dock]]:pb-[calc(5rem+env(safe-area-inset-bottom))]",
        "max-md:has-[[data-tab-bar]]:has-[[data-cart-dock]]:pb-[calc(9rem+env(safe-area-inset-bottom))]",
        className,
      )}
    >
      <PublicHeader className="w-full shrink-0" sticky={false} isNext {...header} />
      <main className={cn("flex-1", mainClassName)}>{children}</main>
      <PublicFooter
        className="shrink-0"
        dir={header.navigation?.dir}
        orderHelp={footerOrderHelp}
        navigationLinks={footerNavigation}
        legalLinks={legalLinks}
        socialLinks={footerSocialLinks}
      />
    </div>
  );
}
