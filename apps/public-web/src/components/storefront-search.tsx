"use client";

import { IconButton } from "@tcg/ui-web/components/primitives/icon-button";
import { Input } from "@tcg/ui-web/components/primitives/input";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import Form from "next/form";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { PRODUCT_QUERY_LIMIT } from "../lib/catalog/collection-queries";
import { StorefrontSearchResults, type SearchPreview } from "./storefront-search-results";

const PREVIEW_LIMIT = 5;

function SearchForm({ arabic, query = "" }: { arabic: boolean; query?: string }) {
  const label = arabic ? "ابحث عن المنتجات" : "Search products";
  const [value, setValue] = useState(query);
  const [open, setOpen] = useState(false);
  const [debounced, setDebounced] = useState("");
  const term = value.trim();
  const show = open && term.length > 0;
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!show) return;
    const timer = window.setTimeout(() => setDebounced(term), 200);
    return () => window.clearTimeout(timer);
  }, [show, term]);

  useEffect(() => {
    if (!show) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !form.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [show]);

  const results = useQuery({
    queryKey: ["storefront", "product-search", term],
    queryFn: async ({ signal }) => {
      // Loaded on the first search: it brings in the Medusa SDK, which no other header code needs.
      const { searchProducts } = await import("../lib/catalog/product-search");
      return searchProducts<SearchPreview>({
        fields: ["id", "title", "thumbnail"],
        filters: { q: term },
        pagination: { take: PREVIEW_LIMIT },
        search_options: { count: "none" },
      }, signal);
    },
    enabled: show && term === debounced,
    retry: false,
    staleTime: 30_000,
  });

  return (
    <Form
      ref={form}
      action="/shop"
      prefetch={false}
      role="search"
      aria-label={label}
      className="relative"
      onSubmit={() => setOpen(false)}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && show) {
          event.preventDefault();
          input.current?.focus();
          setOpen(false);
        }
      }}
    >
      <Input
        ref={input}
        type="search"
        name="q"
        autoComplete="off"
        aria-label={label}
        aria-controls={panelId}
        placeholder={label}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        maxLength={PRODUCT_QUERY_LIMIT}
        // Inset ring: the header packs rows tight, so an outer ring would paint over the logo and icons.
        className="min-h-control-sm ps-12 text-start focus-visible:outline-offset-[-3px]!"
      />
      <IconButton
        type="submit"
        variant="ghost"
        aria-label={label}
        className="absolute inset-y-0 start-0 z-10 my-auto text-wax-ink"
      >
        <Search aria-hidden="true" className="size-5" />
      </IconButton>
      <StorefrontSearchResults
        id={panelId}
        open={show}
        term={term}
        arabic={arabic}
        pending={term !== debounced || results.isPending}
        failed={results.isError}
        hits={results.data?.hits.slice(0, PREVIEW_LIMIT) ?? []}
        onNavigate={() => setOpen(false)}
      />
    </Form>
  );
}

function SearchWithQuery({ arabic }: { arabic: boolean }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const terms = pathname === "/shop" ? params.getAll("q") : [];
  const query = terms.length === 1 ? terms[0]?.trim().slice(0, PRODUCT_QUERY_LIMIT) : undefined;
  return <SearchForm key={`${pathname}:${query ?? ""}`} arabic={arabic} query={query} />;
}

export function StorefrontSearch({ arabic }: { arabic: boolean }) {
  return (
    <Suspense fallback={<SearchForm arabic={arabic} />}>
      <SearchWithQuery arabic={arabic} />
    </Suspense>
  );
}
