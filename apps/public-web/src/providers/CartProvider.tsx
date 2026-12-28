"use client";

import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import type { HttpTypes } from "@medusajs/types";
import { Dialog } from "@tcg/ui-web/components/radix/dialog";
import { ShoppingBag, X } from "lucide-react";
import { CartLine, cartLineName } from "../components/cart-line";
import { money } from "../components/sale-price";
import {
  addCartItem,
  addCartItems,
  readCart,
  updateCartItem,
  removeCartItem,
} from "../lib/commerce/cart-actions";

const CART_QUERY_KEY = ["store-cart"] as const;

type CartContextValue = {
  add: (
    productId: string,
    variantId: string,
    quantity: number,
    options?: { openDrawer?: boolean },
  ) => Promise<string | undefined>;
  changeItem: (lineId: string, quantity?: number) => Promise<string | undefined>;
  lineFor: (variantId: string) => { id: string; quantity: number } | undefined;
  addMany: (
    productId: string,
    items: { variantId: string; quantity: number }[],
  ) => Promise<{ addedVariantIds: string[]; failures: { variantId: string; message: string }[] }>;
  openCart: () => void;
  count: number;
  pending: boolean;
};
const CartContext = createContext<CartContextValue | null>(null);
export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("CartProvider missing");
  return value;
}

/** Screen-reader text after a quantity change, or a removal when there is no quantity. */
function changeAnnouncement(name: string, quantity: number | undefined, cart?: HttpTypes.StoreCart) {
  const change = quantity === undefined ? `${name} removed.` : `${name}, quantity ${quantity}.`;
  if (!cart?.items?.length) return `${change} Your cart is empty.`;
  if (cart.item_subtotal == null || !cart.currency_code) return change;
  return `${change} Subtotal ${money(cart.item_subtotal, cart.currency_code)}.`;
}

function CartSummary({ cart, onCheckout }: { cart: HttpTypes.StoreCart; onCheckout: () => void }) {
  return (
    <>
      {cart.item_subtotal != null && cart.currency_code && (
        <p className="mb-5 flex flex-wrap justify-between gap-x-4 font-display font-semibold">
          <span>Subtotal</span>
          <span>{money(cart.item_subtotal, cart.currency_code)}</span>
        </p>
      )}
      <Link
        href="/checkout"
        onClick={onCheckout}
        className="focus-ring flex min-h-12 w-full items-center justify-center rounded-md bg-primary-500 px-4 font-semibold text-white"
      >
        Proceed to checkout
      </Link>
    </>
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const cartQuery = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: async () => {
      const result = await readCart();
      if (result.kind === "unavailable") throw new Error("Cart unavailable");
      return result;
    },
  });
  const cart = cartQuery.data?.kind === "ready" ? cartQuery.data.cart : undefined;
  const variantCounts =
    cartQuery.data?.kind === "ready" ? cartQuery.data.variantCounts ?? {} : {};
  const mutation = useMutation({
    mutationFn: async (
      input:
        | { kind: "add"; productId: string; variantId: string; quantity: number }
        | { kind: "addMany"; productId: string; items: { variantId: string; quantity: number }[] }
        | { kind: "update"; lineId: string; quantity: number }
        | { kind: "remove"; lineId: string },
    ) => {
      if (input.kind === "add")
        return addCartItem(input.productId, input.variantId, input.quantity);
      if (input.kind === "addMany")
        return addCartItems(input.productId, input.items);
      if (input.kind === "update")
        return updateCartItem(input.lineId, input.quantity);
      return removeCartItem(input.lineId);
    },
    onMutate: () => queryClient.cancelQueries({ queryKey: CART_QUERY_KEY }),
    onSuccess: (result) => {
      if (result.kind === "ready" || result.kind === "empty")
        queryClient.setQueryData(CART_QUERY_KEY, result);
      if (result.kind === "batch" && result.cartState)
        queryClient.setQueryData(CART_QUERY_KEY, result.cartState);
    },
    onSettled: (result) => {
      if (!result || result.kind === "error" || (result.kind === "batch" && !result.cartState))
        void queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
    },
  });
  const [mutationError, setMutationError] = useState("");
  const [open, setOpen] = useState(false);
  // Spoken by screen readers after a drawer change; cleared on open so an old change is not read again.
  const [announcement, setAnnouncement] = useState("");
  // A refresh keeps the cart on screen; only a first load or a retry shows the loader.
  const loading = cartQuery.isLoading || (cartQuery.isError && cartQuery.isFetching);
  const pending = mutation.isPending;
  const error = cartQuery.isError ? "Your cart is temporarily unavailable." : "";
  const pendingRef = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const count = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const add = async (
    productId: string,
    variantId: string,
    quantity: number,
    { openDrawer = true }: { openDrawer?: boolean } = {},
  ) => {
    if (pendingRef.current) return "Please wait for the current request.";
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    pendingRef.current = true;
    try {
      const result = await mutation.mutateAsync({
        kind: "add",
        productId,
        variantId,
        quantity,
      });
      if (result.kind === "error") return result.message;
      setMutationError("");
      setAnnouncement("");
      if (openDrawer) setOpen(true);
      return undefined;
    } catch {
      return "We couldn’t add this item. Please try again.";
    } finally {
      pendingRef.current = false;
    }
  };
  const addMany = async (productId: string, items: { variantId: string; quantity: number }[]) => {
    if (pendingRef.current) {
      return {
        addedVariantIds: [],
        failures: items.map((item) => ({ variantId: item.variantId, message: "Please wait for the current request." })),
      };
    }
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    pendingRef.current = true;
    try {
      const result = await mutation.mutateAsync({ kind: "addMany", productId, items });
      if (result.kind === "batch" && result.addedVariantIds.length) {
        setMutationError("");
        setAnnouncement("");
        setOpen(true);
      }
      return result.kind === "batch"
        ? { addedVariantIds: result.addedVariantIds, failures: result.failures }
        : { addedVariantIds: [], failures: items.map((item) => ({ variantId: item.variantId, message: "We couldn’t add this card. Please try again." })) };
    } catch {
      return {
        addedVariantIds: [],
        failures: items.map((item) => ({ variantId: item.variantId, message: "We couldn’t add this card. Please try again." })),
      };
    } finally {
      pendingRef.current = false;
    }
  };
  /** Updates a line, or removes it without a quantity. Returns the error shown, if any. */
  const changeItem = async (lineId: string, quantity?: number) => {
    if (pendingRef.current) return "Please wait for the current request.";
    pendingRef.current = true;
    setMutationError("");
    setAnnouncement("");
    const item = cart?.items?.find((line) => line.id === lineId);
    let message: string | undefined;
    try {
      const result = await mutation.mutateAsync(
        quantity === undefined
          ? { kind: "remove", lineId }
          : { kind: "update", lineId, quantity },
      );
      if (result.kind === "error") message = result.message;
      else if (result.kind !== "ready" && result.kind !== "empty")
        message = "Your cart could not be refreshed. Please try again.";
      else if (item)
        setAnnouncement(changeAnnouncement(cartLineName(item), quantity, result.kind === "ready" ? result.cart : undefined));
    } catch {
      message = "Couldn’t update your cart. Please try again.";
    } finally {
      pendingRef.current = false;
    }
    if (message) setMutationError(message);
    return message;
  };
  /** Removes a drawer row, then focuses its neighbour, or the title when the cart is empty. */
  const removeLine = async (lineId: string, row: HTMLLIElement | null) => {
    const neighbour = row?.nextElementSibling ?? row?.previousElementSibling;
    if (await changeItem(lineId)) return;
    (neighbour instanceof HTMLElement ? neighbour : titleRef.current)?.focus();
  };
  const lineFor = (variantId: string) =>
    cart?.items?.find((item) => item.variant_id === variantId);
  const openCart = () => {
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setAnnouncement("");
    setOpen(true);
    if (!pendingRef.current) void cartQuery.refetch();
  };
  return (
    <CartContext.Provider value={{ add, addMany, changeItem, lineFor, openCart, count, pending }}>
      {children}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Content
          placement="end"
          className="p-0"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (returnFocus.current?.isConnected) {
              event.preventDefault();
              returnFocus.current.focus();
            }
          }}
        >
          <div className="flex items-center justify-between border-b border-wax-line p-6">
            <Dialog.Title ref={titleRef} tabIndex={-1} className="focus-ring">
              Your cart
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close cart"
                className="focus-ring grid size-11 place-items-center"
              >
                <X aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-auto p-6">
            {loading ? (
              <BrandLoader label="Loading your cart…" />
            ) : error ? (
              <div role="alert">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => void cartQuery.refetch()}
                  className="focus-ring mt-3 underline"
                >
                  Try again
                </button>
              </div>
            ) : !cart?.items?.length ? (
              <p>Your cart is empty.</p>
            ) : (
              <ul className="space-y-5">
                {cart.items.map((item) => (
                  <CartLine
                    key={item.id}
                    item={item}
                    currency={cart.currency_code}
                    showVariant={!item.product_id || variantCounts[item.product_id] !== 1}
                    pending={pending}
                    onQuantity={(quantity) => void changeItem(item.id, quantity)}
                    onRemove={(row) => void removeLine(item.id, row)}
                  />
                ))}
              </ul>
            )}
          </div>
          <p role="status" className="sr-only">{announcement}</p>
          {mutationError && (
            <p role="alert" className="px-6 pb-3 text-sm text-danger-600">
              {mutationError}
            </p>
          )}
          <div
            className="border-t border-wax-line p-6"
            style={{
              paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            }}
          >
            {!loading && !error && !!cart?.items?.length && (
              <CartSummary cart={cart} onCheckout={() => setOpen(false)} />
            )}
          </div>
        </Dialog.Content>
      </Dialog.Root>
    </CartContext.Provider>
  );
}
export function CartButton() {
  const { openCart, count } = useCart();
  return (
    <button
      type="button"
      onClick={openCart}
      className="focus-ring relative grid size-11 place-items-center rounded-md text-brand-ink"
      aria-label="Open cart"
    >
      <ShoppingBag aria-hidden="true" className="size-5" />
      <span
        aria-live="polite"
        aria-atomic="true"
        // Stays mounted for the live region; an empty cart shows no "0" badge, matching the wishlist.
        className={`absolute -inset-e-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-signature-lime-500 px-1 text-xs font-bold text-primary-700 ${count ? "" : "sr-only"}`}
      >
        {count}
      </span>
    </button>
  );
}
