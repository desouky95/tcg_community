"use client";

import { usePathname } from "next/navigation";

const commercePaths = ["/shop", "/categories", "/collections", "/checkout", "/wishlist", "/account/orders"];

/** Renders `commerce` on buying routes and `other` everywhere else. */
export function CommerceRoute({ commerce, other = null }: { commerce: React.ReactNode; other?: React.ReactNode }) {
  const pathname = usePathname();
  // Home is the storefront landing.
  return pathname === "/" || commercePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ? commerce : other;
}
