"use client";

import { useShopCompactMode } from "./compact-preference";

export function ShopProductHeading() {
  const compact = useShopCompactMode();
  return <h2 id="all-products" className={`font-display font-semibold tracking-tight ${compact ? "mb-3 text-2xl sm:text-3xl" : "mb-5 text-2xl sm:text-3xl"}`}>All products</h2>;
}
