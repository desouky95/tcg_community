"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  readWishlist,
  toggleWishlistItem,
  type WishlistState,
} from "../lib/commerce/wishlist-actions";

const WISHLIST_QUERY_KEY = ["store-wishlist"] as const;

const noSubscription = () => () => {};

export function useWishlist() {
  // Streamed cards can hydrate after the list has loaded; show the server's loading state for that first render.
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: WISHLIST_QUERY_KEY, queryFn: readWishlist });
  const mutation = useMutation({
    mutationFn: toggleWishlistItem,
    onMutate: () => queryClient.cancelQueries({ queryKey: WISHLIST_QUERY_KEY }),
    onSuccess: (result) => {
      if (result.kind === "ready") queryClient.setQueryData(WISHLIST_QUERY_KEY, result);
    },
  });
  const items = hydrated && query.data?.kind === "ready" ? query.data.items : [];
  return {
    items,
    loading: !hydrated || query.isLoading,
    unavailable: query.data?.kind === "unavailable" || query.isError,
    failed: mutation.data?.kind === "unavailable",
    pending: mutation.isPending,
    toggle: (variantId: string): Promise<WishlistState> =>
      mutation.mutateAsync(variantId).catch(() => ({ kind: "unavailable" as const })),
    saved: (variantId: string) => items.some((item) => item.product_variant_id === variantId),
  };
}

export function WishlistLink() {
  const { items } = useWishlist();
  return (
    <Link
      href="/wishlist"
      className="focus-ring relative grid size-11 place-items-center rounded-md text-brand-ink"
      aria-label={`Wishlist, ${items.length} saved`}
    >
      <Heart aria-hidden="true" className="size-5" />
      {items.length > 0 && (
        <span
          aria-hidden="true"
          className="absolute -inset-e-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-signature-lime-500 px-1 text-xs font-bold text-primary-700"
        >
          {items.length}
        </span>
      )}
    </Link>
  );
}

export function SaveToWishlistButton({ variantId }: { variantId: string }) {
  const { saved, toggle, pending, loading, failed } = useWishlist();
  const isSaved = saved(variantId);
  return (
    <div>
      <button
        type="button"
        aria-pressed={isSaved}
        disabled={!variantId || pending || loading}
        onClick={() => toggle(variantId)}
        className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-md px-1 font-semibold underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Heart
          aria-hidden="true"
          className={`size-5 transition-transform duration-200 ease-out motion-reduce:transition-none ${isSaved ? "scale-110 fill-accent-500 text-accent-500" : ""}`}
        />
        {isSaved ? "Saved to wishlist" : "Save to wishlist"}
      </button>
      {failed && (
        <p role="alert" className="mt-1 text-sm font-semibold">
          Your wishlist couldn’t be updated. Please try again.
        </p>
      )}
    </div>
  );
}
