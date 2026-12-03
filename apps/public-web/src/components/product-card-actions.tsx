"use client";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Heart, Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useCart } from "../providers/CartProvider";
import { useWishlist } from "./wishlist";

const morph = { type: "spring", bounce: 0, duration: 0.32 } as const;
// Hover-capable layouts reveal controls on hover or keyboard focus; touch layouts always show them.
const reveal =
  "md:translate-y-1 md:opacity-0 md:transition md:duration-200 md:ease-out md:group-hover/card:translate-y-0 md:group-hover/card:opacity-100 md:group-focus-within/card:translate-y-0 md:group-focus-within/card:opacity-100 md:data-[active=true]:translate-y-0 md:data-[active=true]:opacity-100 motion-reduce:md:translate-y-0";
const control =
  "focus-ring grid size-10 shrink-0 place-items-center disabled:cursor-not-allowed disabled:opacity-50";

type QuickAdd = { productId: string; variantId: string; max: number };

/** Floating wishlist and cart controls over a listing card's artwork. Siblings of the card link, never inside it. */
export function ProductCardActions({
  title,
  wishlistVariantId,
  quickAdd,
  packOpener = false,
}: {
  title: string;
  wishlistVariantId?: string;
  quickAdd?: QuickAdd;
  /** The card shows its own pack button; the heart hides while the pack is open. */
  packOpener?: boolean;
}) {
  const { lineFor } = useCart();
  const line = quickAdd ? lineFor(quickAdd.variantId) : undefined;
  return (
    <MotionConfig reducedMotion="user">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-50 aspect-square">
        {wishlistVariantId && (
          <WishlistToggle
            title={title}
            variantId={wishlistVariantId}
            // On narrow cards the open stepper needs the full bottom edge, so the heart steps up.
            // The opened pack's reveal needs the whole artwork, so the heart steps out of the way.
            className={line ? "@max-[11.5rem]/card:bottom-14" : packOpener ? "group-has-[[data-opened=true]]/card:invisible" : ""}
          />
        )}
        {quickAdd && <QuickAddStepper title={title} {...quickAdd} />}
      </div>
    </MotionConfig>
  );
}

function WishlistToggle({ title, variantId, className }: { title: string; variantId: string; className: string }) {
  const { saved, toggle, loading } = useWishlist();
  const [busy, setBusy] = useState(false);
  const isSaved = saved(variantId);
  return (
    <button
      type="button"
      data-active={isSaved}
      aria-pressed={isSaved}
      aria-label={isSaved ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
      disabled={busy || loading}
      onClick={async () => {
        setBusy(true);
        const result = await toggle(variantId);
        setBusy(false);
        if (result.kind !== "ready") toast.error("Your wishlist couldn’t be updated. Please try again.");
      }}
      className={`${control} ${reveal} ${className} pointer-events-auto absolute bottom-2 start-2 rounded-md bg-paper-50 text-primary-500 shadow-soft transition-[bottom] hover:bg-white sm:bottom-3 sm:start-3`}
    >
      <Heart
        aria-hidden="true"
        className={`size-5 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out ${isSaved ? "scale-110 fill-accent-500 text-accent-500" : ""}`}
      />
    </button>
  );
}

function QuickAddStepper({ title, productId, variantId, max }: { title: string } & QuickAdd) {
  const { add, changeItem, lineFor, pending } = useCart();
  const [busy, setBusy] = useState(false);
  const line = lineFor(variantId);
  const run = async (action: () => Promise<string | undefined>) => {
    setBusy(true);
    const message = await action();
    setBusy(false);
    if (message) toast.error(message);
  };
  const disabled = busy || pending;
  return (
    <motion.div
      layout
      transition={morph}
      style={{ borderRadius: 8 }}
      data-active={!!line}
      role="group"
      aria-label={`${title} in cart`}
      aria-busy={busy}
      className={`${reveal} pointer-events-auto absolute bottom-2 end-2 flex items-center overflow-hidden bg-primary-500 text-paper-50 shadow-lifted sm:bottom-3 sm:end-3`}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {line && (
          <motion.div
            key="decrease"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={morph}
            className="flex items-center"
          >
            <button
              type="button"
              disabled={disabled}
              aria-label={line.quantity > 1 ? `Decrease quantity of ${title}` : `Remove ${title} from cart`}
              onClick={() =>
                void run(() => changeItem(line.id, line.quantity > 1 ? line.quantity - 1 : undefined))
              }
              className={`${control} hover:bg-white/10`}
            >
              {line.quantity > 1 ? (
                <Minus aria-hidden="true" className="size-4" />
              ) : (
                <Trash2 aria-hidden="true" className="size-4" />
              )}
            </button>
            <motion.span
              key={line.quantity}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={morph}
              aria-live="polite"
              aria-label={`${line.quantity} in cart`}
              className="min-w-5 text-center font-display text-sm font-semibold tabular-nums"
            >
              {line.quantity}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        layout="position"
        transition={morph}
        type="button"
        disabled={disabled || (!!line && line.quantity >= max)}
        aria-label={line ? `Increase quantity of ${title}` : `Add ${title} to cart`}
        onClick={() =>
          void run(() =>
            line
              ? changeItem(line.id, line.quantity + 1)
              : add(productId, variantId, 1, { openDrawer: false }),
          )
        }
        className={`${control} hover:bg-white/10 ${busy ? "motion-safe:animate-pulse" : ""}`}
      >
        <Plus aria-hidden="true" className="size-5" />
      </motion.button>
    </motion.div>
  );
}
