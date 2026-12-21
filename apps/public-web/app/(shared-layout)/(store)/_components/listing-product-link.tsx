"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * Links to the clean product URL so crawlers find one URL per product. A click in
 * the app still carries the listing (`data-from`) for the product breadcrumb.
 */
export function ListingProductLink({
  "data-from": from,
  href,
  ...props
}: ComponentProps<typeof Link> & { "data-from"?: string }) {
  const router = useRouter();
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        if (!from) return;
        event.preventDefault();
        router.push(`${href}?${from}`);
      }}
    />
  );
}
