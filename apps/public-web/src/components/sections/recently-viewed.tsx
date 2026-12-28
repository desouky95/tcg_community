"use client";

import { Button } from "@tcg/ui-web/components/primitives/button";
import { Rail } from "@tcg/ui-web/components/patterns/rail";
import Link from "next/link";
import { useEffect, useState } from "react";
import { railLabels } from "./shared";
import { recentlyViewedProducts, type RecentProduct } from "../../lib/sections/recently-viewed-actions";

const KEY = "np:recently-viewed";
const MAX = 10;

function read(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** Product page: remember this product, newest first. */
export function TrackRecentlyViewed({ productId }: { productId: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify([productId, ...read().filter((id) => id !== productId)].slice(0, MAX)));
    } catch {
      // Private mode or full storage: recently viewed just stays empty.
    }
  }, [productId]);
  return null;
}

/** #13: renders nothing until the shopper has history, so a first visit shows no empty section. */
export function RecentlyViewed({ limit, heading, locale, exclude }: { limit: number; heading: string; locale: "en" | "ar"; exclude?: string }) {
  const [products, setProducts] = useState<RecentProduct[]>([]);
  const ar = locale === "ar";
  useEffect(() => {
    const ids = read().filter((id) => id !== exclude).slice(0, limit);
    if (ids.length) recentlyViewedProducts(ids).then(setProducts, () => setProducts([]));
  }, [limit, exclude]);
  if (!products.length) return null;
  const clear = () => {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setProducts([]);
  };
  return (
    <section aria-label={heading} dir={ar ? "rtl" : "ltr"} className="px-gutter pt-16 pb-section">
      <div className="mx-auto max-w-360">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6 border-b border-divider-300 pb-6">
          <h2 className="font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.05] font-bold tracking-[-0.03em] text-brand-ink">{heading}</h2>
          <Button variant="ghost" tone="primary" size="sm" onClick={clear} className="font-display text-[0.9375rem] font-semibold text-brand-ink underline-offset-4 hover:underline">
            {ar ? "مسح" : "Clear"}
          </Button>
        </div>
        <Rail label={heading} slideClassName="flex-[0_0_min(300px,80vw)]" gapClassName="gap-3" {...railLabels({ locale })}>
          {products.map((product) => (
            <Link key={product.id} href={`/shop/${product.handle}`} className="group focus-ring grid grid-cols-[64px_1fr] items-center gap-3.5 rounded-xl border border-paper-200 bg-white p-2.5 text-brand-ink transition-colors hover:border-secondary-500 dark:border-border dark:bg-card">
              {product.thumbnail ? <img src={product.thumbnail} alt="" loading="lazy" className="size-16 rounded-lg bg-paper-100 object-contain p-1 dark:bg-surface-well" /> : <span className="size-16 rounded-lg bg-paper-100" />}
              <span className="min-w-0">
                <span className="line-clamp-2 font-display text-[0.9375rem] leading-[1.25] font-semibold">{product.title}</span>
                <span className="mt-0.5 block text-sm text-brand-ink-muted tabular-nums">{product.soldOut ? (ar ? "نفد" : "Sold out") : product.price}</span>
              </span>
            </Link>
          ))}
        </Rail>
      </div>
    </section>
  );
}
