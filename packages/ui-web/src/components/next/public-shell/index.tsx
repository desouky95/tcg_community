import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../../../lib/cn";
import { PublicHeader, type PublicHeaderProps } from "../public-header";
import { PublicFooter } from "../../patterns";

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
  > & {
    mainClassName?: string;
    legalLinks?: React.ReactNode;
    footerNavigation?: React.ReactNode;
    footerOrderHelp?: React.ReactNode;
    footerSocialLinks?: React.ReactNode;
  };

export function PublicShell({
  children,
  currentPath,
  Link,
  links,
  authenticated,
  className,
  mainClassName,
  legalLinks,
  footerNavigation,
  footerOrderHelp,
  footerSocialLinks,
  isNext = true,
  config = {},
  storeNavigation = false,
  navigation,
  cartAction,
  accountAction,
  search,
  logo,
  ...props
}: PublicShellProps) {
  return (
    <div
      {...props}
      className={cn(
        "wax-page flex min-h-dvh flex-col bg-background font-brand text-foreground",
        className,
      )}
    >
      <PublicHeader
        className="w-full shrink-0"
        sticky={false}
        Link={Link}
        currentPath={currentPath}
        links={links}
        authenticated={authenticated}
        applink={props.applink}
        isNext
        config={config}
        storeNavigation={storeNavigation}
        navigation={navigation}
        cartAction={cartAction}
        accountAction={accountAction}
        search={search}
        logo={logo}
      />
      <main className={cn("flex-1", mainClassName)}>{children}</main>
      <PublicFooter
        className="shrink-0"
        dir={navigation?.dir}
        orderHelp={footerOrderHelp}
        navigationLinks={footerNavigation}
        legalLinks={legalLinks}
        socialLinks={footerSocialLinks}
      />
    </div>
  );
}
