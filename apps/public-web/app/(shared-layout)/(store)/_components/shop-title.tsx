"use client";

import { useShopCompactMode } from "./compact-preference";

export function ShopTitle({ title, description }: { title: string; description?: string }) {
  const compact = useShopCompactMode();
  return <header className="max-w-3xl">
    <h1 className={`font-display font-semibold leading-[1.05] tracking-tight ${compact ? "text-3xl" : "text-[clamp(2.4rem,5vw,4rem)]"}`}>{title}</h1>
    {!compact && description && <p className="mt-4 max-w-2xl text-primary-400">{description}</p>}
  </header>;
}
