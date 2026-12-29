"use client";
import { cardImage } from "../../../src/lib/images";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Heart, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ProductCardArt } from "@tcg/ui-web/components/patterns/product-card";
import { Skeleton } from "@tcg/ui-web/components/primitives/skeleton";
import { StatusBadge } from "@tcg/ui-web/components/primitives/status-badge";
import { ViewToggle } from "@tcg/ui-web/components/patterns/view-toggle";
import { EmptyStatePanel } from "@tcg/ui-web/components/patterns/empty-state-panel";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { useWishlist } from "../../../src/components/wishlist";
import type { WishlistItem } from "../../../src/lib/commerce/wishlist-actions";

type View = "grid" | "list";
const VIEW_KEY = "next_pull_wishlist_view";
const GRID = "grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-6 lg:grid-cols-4";
const ROWS = "divide-y divide-wax-line border-y border-wax-line";
const glide = { type: "spring", bounce: 0, duration: 0.45 } as const;

/** Same labels and stock rule as listing cards, applied to the saved variant. */
function describe({ product_variant: variant }: WishlistItem) {
  const product = variant.product;
  const type = product?.type?.value;
  const price = variant.calculated_price;
  return {
    variant,
    product,
    name: product?.title || variant.title || "Saved product",
    href: product ? `/shop/${product.id}` : undefined,
    label: type === "Coming Soon" || type === "Pre-order" ? type : undefined,
    soldOut:
      variant.manage_inventory === true &&
      variant.allow_backorder !== true &&
      typeof variant.availability === "number" &&
      variant.availability <= 0,
    price:
      price?.calculated_amount != null && price.currency_code
        ? new Intl.NumberFormat("en", { style: "currency", currency: price.currency_code }).format(
            price.calculated_amount,
          )
        : undefined,
  };
}

export function WishlistItems() {
  const { items, loading, unavailable, failed, pending, toggle } = useWishlist();
  const [view, setView] = useState<View>("grid");
  const [removing, setRemoving] = useState<string>();

  useEffect(() => {
    try {
      if (localStorage.getItem(VIEW_KEY) === "list") setView("list");
    } catch {
      /* Storage blocked; grid stays the default. */
    }
  }, []);
  const choose = (next: View) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* Choice lasts for this visit only. */
    }
  };
  const remove = async (variantId: string) => {
    setRemoving(variantId);
    await toggle(variantId);
    setRemoving(undefined);
  };

  if (unavailable)
    return (
      <p role="alert" className="mt-10">
        Your wishlist is temporarily unavailable. Please try again later.
      </p>
    );
  if (!loading && !items.length)
    return (
      <EmptyStatePanel
        className="mt-10"
        title="Nothing saved yet"
        description="Tap “Save to wishlist” on any product to keep it here."
        action={
          <TextLink asChild>
            <Link href="/shop">Browse the shop</Link>
          </TextLink>
        }
      />
    );

  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-10 flex items-center justify-between gap-4 border-b border-wax-line pb-4">
        <p className="text-sm text-wax-muted" aria-live="polite">
          {loading ? "Loading your wishlist…" : `${items.length} saved ${items.length === 1 ? "item" : "items"}`}
        </p>
        <ViewToggle value={view} onChange={choose} />
      </div>
      {failed && (
        <p role="alert" className="mt-4 text-sm font-semibold">
          Your wishlist couldn’t be updated. Please try again.
        </p>
      )}
      {loading ? (
        <Placeholder view={view} />
      ) : (
        // One element per item in both views, so Motion can morph each card into its row and back.
        <ul className={`relative ${view === "grid" ? `mt-8 ${GRID}` : `mx-auto mt-4 max-w-4xl border-b border-wax-line`}`}>
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((item) => (
              <Item
                key={item.id}
                id={item.id}
                grid={view === "grid"}
                {...describe(item)}
                pending={pending}
                busy={removing === item.product_variant.id}
                onRemove={() => remove(item.product_variant.id)}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </MotionConfig>
  );
}

type ItemProps = ReturnType<typeof describe> & {
  id: string;
  grid: boolean;
  pending: boolean;
  busy: boolean;
  onRemove: () => void;
};

function Item({ id, grid, variant, product, name, href, label, soldOut, price, pending, busy, onRemove }: ItemProps) {
  const Frame = href ? Link : "div";
  const status = (label || soldOut) && (
    <motion.span layoutId={`wishlist-status-${id}`} transition={glide} className={grid ? "absolute end-3 top-3" : "mt-2 inline-flex"}>
      {label ? (
        <StatusBadge tone="warning" className="bg-background">
          {label}
        </StatusBadge>
      ) : (
        <span className="rounded-md bg-primary-500 px-2.5 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
          Sold out
        </span>
      )}
    </motion.span>
  );
  return (
    <motion.li
      layout="position"
      transition={glide}
      exit={{ opacity: 0, scale: 0.96, filter: "blur(4px)", transition: { duration: 0.2 } }}
      aria-busy={busy}
      className={`@container/item relative border-t transition-[border-color,opacity] duration-300 aria-busy:opacity-50 ${
        grid ? "border-transparent" : "flex items-center gap-2 border-wax-line py-5 delay-150"
      }`}
    >
      <Frame
        href={href as string}
        className={`group focus-ring flex min-w-0 rounded-xl text-brand-ink ${
          grid ? "h-full flex-col" : "flex-1 items-center gap-4 sm:gap-6"
        }`}
      >
        {/* Square in both views, so the art scales evenly while it morphs; Motion keeps the radius true. */}
        <motion.div
          layout
          transition={glide}
          style={{ borderRadius: 12 }}
          className={`shrink-0 overflow-hidden ${grid ? "aspect-square w-full" : "size-20 sm:size-28"}`}
        >
          <ProductCardArt fluid {...cardImage(product?.thumbnail)} className="size-full rounded-none" />
        </motion.div>
        <motion.div
          layout="position"
          transition={glide}
          className={`min-w-0 ${grid ? "flex flex-1 flex-col px-1 pb-2 pt-4" : "flex-1"}`}
        >
          <h2
            className={`font-display font-semibold leading-snug wrap-anywhere underline-offset-4 group-hover:underline group-focus-visible:underline ${
              grid ? "text-sm sm:text-base" : "sm:text-lg"
            }`}
          >
            {name}
          </h2>
          {variant.title && product?.title && variant.title !== product.title && (
            <p className="mt-1 text-sm text-wax-muted">{variant.title}</p>
          )}
          {!grid && status}
          {price && (
            <p className={`font-display font-semibold tabular-nums ${grid ? "mt-auto pt-3 text-base sm:text-lg" : "mt-2"}`}>
              {price}
            </p>
          )}
        </motion.div>
      </Frame>
      {grid && status}
      {/* The saved heart over the art becomes the row's remove control. */}
      <motion.button
        layout="position"
        transition={glide}
        type="button"
        aria-label={`Remove ${name} from wishlist`}
        disabled={pending}
        onClick={onRemove}
        className={`focus-ring grid shrink-0 place-items-center rounded-md text-brand-ink disabled:cursor-not-allowed disabled:opacity-50 ${
          grid
            ? "absolute start-2 top-[calc(100cqw-3.25rem)] size-11 bg-background shadow-soft hover:bg-card sm:start-3 sm:top-[calc(100cqw-3.5rem)]"
            : "size-11 transition-colors hover:bg-surface-sunken"
        }`}
      >
        {grid ? (
          <Heart aria-hidden="true" className="size-5 scale-110 fill-accent-500 text-accent-500" />
        ) : (
          <Trash2 aria-hidden="true" className="size-4" />
        )}
      </motion.button>
    </motion.li>
  );
}

function Placeholder({ view }: { view: View }) {
  const slots = [0, 1, 2, 3];
  return view === "grid" ? (
    <div className={`mt-8 ${GRID}`}>
      {slots.map((slot) => (
        <div key={slot}>
          <Skeleton className="aspect-square rounded-xl" />
          <Skeleton className="mt-4 h-4 w-3/4" />
          <Skeleton className="mt-3 h-5 w-1/3" />
        </div>
      ))}
    </div>
  ) : (
    <div className={`mx-auto mt-4 max-w-4xl ${ROWS}`}>
      {slots.map((slot) => (
        <div key={slot} className="flex items-center gap-4 py-5 sm:gap-6">
          <Skeleton className="size-20 shrink-0 rounded-xl sm:size-28" />
          <div className="flex-1">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="mt-3 h-4 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
