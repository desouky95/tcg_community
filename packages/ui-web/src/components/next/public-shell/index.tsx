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
    | "categories"
    | "navigation"
    | "cartAction"
    | "accountAction"
  > & { mainClassName?: string; legalLinks?: React.ReactNode };

export function PublicShell({
  children,
  currentPath,
  Link,
  links,
  authenticated,
  className,
  mainClassName,
  legalLinks,
  isNext = true,
  config = {},
  storeNavigation = false,
  categories = [],
  navigation,
  cartAction,
  accountAction,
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
        Link={Link}
        currentPath={currentPath}
        links={links}
        authenticated={authenticated}
        applink={props.applink}
        isNext
        config={config}
        storeNavigation={storeNavigation}
        categories={categories}
        navigation={navigation}
        cartAction={cartAction}
        accountAction={accountAction}
      />
      <main className={cn("flex-1", mainClassName)}>{children}</main>
      <PublicFooter className="shrink-0" legalLinks={legalLinks} />
    </div>
  );
}
