"use client";

import { resizedImage } from "../lib/images";
import { ArrowRight, Package } from "lucide-react";
import Link from "next/link";
import { cn } from "@tcg/ui-web/lib";

export type SearchPreview = { title: string | null; thumbnail: string | null };

export function StorefrontSearchResults({
  id,
  open,
  term,
  arabic,
  pending,
  failed,
  hits,
  onNavigate,
}: {
  id: string;
  open: boolean;
  term: string;
  arabic: boolean;
  pending: boolean;
  failed: boolean;
  hits: { id: string; document: SearchPreview }[];
  onNavigate: () => void;
}) {
  const products = hits.filter(({ document }) => document.title);
  const status = pending
    ? (arabic ? "جارٍ البحث…" : "Searching…")
    : failed
      ? (arabic ? "البحث غير متاح مؤقتًا." : "Search is temporarily unavailable.")
      : products.length === 0
        ? (arabic ? "لا توجد منتجات مطابقة." : "No matching products.")
        : "";
  return (
    <div
      id={id}
      inert={!open}
      className={cn(
        "absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-lg border border-wax-line bg-background text-foreground shadow-pop",
        "motion-safe:transition-[visibility,opacity,translate] motion-safe:duration-150",
        !open && "invisible opacity-0 motion-safe:-translate-y-1",
      )}
    >
      <p role="status" className={status ? "px-4 py-3 text-sm text-wax-muted" : "sr-only"}>
        {status || (arabic ? "نتائج البحث متاحة." : "Product matches available.")}
      </p>
      {!status && (
        <ul className="max-h-[min(48dvh,20rem)] divide-y divide-wax-line overflow-y-auto overscroll-contain">
          {products.map(({ id: productId, document }) => (
            <li key={productId}>
              <Link
                href={`/shop/${encodeURIComponent(productId)}`}
                prefetch={false}
                onNavigate={onNavigate}
                className="focus-ring flex min-h-14 items-center gap-3 px-3 py-2 text-sm font-semibold outline-offset-[-3px] hover:bg-muted"
              >
                <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm bg-muted text-wax-muted">
                  {document.thumbnail
                    ? <img {...resizedImage(document.thumbnail, "36px")} alt="" className="size-full object-contain" />
                    : <Package aria-hidden="true" className="size-4" />}
                </span>
                <span className="line-clamp-2 wrap-anywhere">{document.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        href={{ pathname: "/shop", query: { q: term } }}
        prefetch={false}
        onNavigate={onNavigate}
        className="focus-ring flex min-h-11 items-center justify-between gap-3 border-t border-wax-line px-4 py-2 text-sm font-semibold outline-offset-[-3px] hover:bg-muted"
      >
        {arabic ? "عرض كل النتائج" : "View all results"}
        <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
      </Link>
    </div>
  );
}
