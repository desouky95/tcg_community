"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import type { HttpTypes } from "@medusajs/types";
import { useCart } from "../../../../../../src/providers/CartProvider";
import { BottomDock } from "../../../../../../src/components/bottom-dock";
import { SaveToWishlistButton } from "../../../../../../src/components/wishlist";
import { money, SalePrice, type PromotionBadge } from "../../../../../../src/components/sale-price";

function availability(variant: HttpTypes.StoreProductVariant | undefined) {
  if (!variant) return "unavailable";
  if (variant.manage_inventory === false || variant.allow_backorder) return "available";
  if (typeof variant.inventory_quantity !== "number") return "unknown";
  return variant.inventory_quantity > 0 ? "available" : "unavailable";
}
export function PurchasePanel({ productId, productType, variants, regionId, badges = {}, preview = false }: { productId: string; productType?: string; variants: HttpTypes.StoreProductVariant[]; regionId?: string; badges?: Record<string, PromotionBadge>; preview?: boolean }) {
  const [selectedId, setSelectedId] = useState(variants[0]?.id ?? "");
  const [quantityInput, setQuantityInput] = useState("1");
  const quantityId = useId();
  const [error, setError] = useState("");
  const { add, pending } = useCart();
  const selected = variants.find(variant => variant.id === selectedId);
  const comingSoon = productType === "Coming Soon";
  const preorder = productType === "Pre-order";
  const status = comingSoon ? "unavailable" : availability(selected);
  const price = selected?.calculated_price;
  const priceAvailable = price?.calculated_amount != null && !!price.currency_code && !!regionId;
  const max = selected?.manage_inventory && !selected.allow_backorder && typeof selected.inventory_quantity === "number" ? Math.min(99, selected.inventory_quantity) : 99;
  const quantity = quantityInput === "" ? NaN : Number(quantityInput);
  const validQuantity = Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= max;
  const addButton = useRef<HTMLButtonElement>(null);
  const [scrolledPastAdd, setScrolledPastAdd] = useState(false);
  useEffect(() => {
    const button = addButton.current;
    if (!button) return;
    // The huge bottom margin counts a button further down the page as in view, so only scrolling past it shows the bar.
    // The top margin is the pinned header, which covers the button.
    const observer = new IntersectionObserver(([entry]) => setScrolledPastAdd(!entry.isIntersecting), { rootMargin: "-64px 0px 100000px 0px", threshold: 0.5 });
    observer.observe(button);
    return () => observer.disconnect();
  }, []);
  const purchasable = !preview && priceAvailable && status === "available";
  const chosen = [variants.length > 1 && selected?.title, validQuantity && quantity > 1 && `Qty ${quantity}`].filter(Boolean).join(" · ");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!purchasable || !selected || !validQuantity) return;
    setError("");
    const message = await add(productId, selected.id, quantity);
    if (message) setError(message);
  }
  return <form method="post" action="/api/cart/add" onSubmit={submit} className="mt-6 space-y-6">
    <input type="hidden" name="product_id" value={productId} />
    {variants.length <= 1 && <input type="hidden" name="variant_id" value={selectedId} />}
    <div>{priceAvailable ? <p className="font-display text-3xl font-semibold"><SalePrice price={money(price.calculated_amount!, price.currency_code!)} was={(price.original_amount ?? 0) > price.calculated_amount! ? money(price.original_amount!, price.currency_code!) : null} badge={badges[selectedId]} withEnd /></p> : <p className="font-semibold">Price unavailable</p>}
      <p className="mt-3 text-sm font-semibold">{comingSoon ? "Coming Soon" : preorder ? "Pre-order — ships when available" : status === "available" ? (selected?.allow_backorder && selected.manage_inventory !== false && (selected.inventory_quantity ?? 0) <= 0 ? "Available to order" : "In stock") : status === "unknown" ? "Availability unavailable" : "Out of stock"}</p>
    </div>
    {variants.length > 1 && <label className="block text-sm font-semibold">Variant<select name="variant_id" value={selectedId} onChange={event => { setSelectedId(event.target.value); setQuantityInput("1"); setError(""); }} className="mt-2 min-h-12 w-full rounded-md border border-wax-line bg-card px-3">{variants.map(variant => <option key={variant.id} value={variant.id}>{variant.title}</option>)}</select></label>}
    <div>
      <label htmlFor={quantityId} className="block text-sm font-semibold">Quantity</label>
      <div className="mt-2 flex flex-wrap items-stretch gap-3">
        <div className="flex h-14 shrink-0 items-stretch rounded-md border border-wax-line bg-card">
          <button type="button" aria-label="Decrease quantity" disabled={pending || status !== "available" || (Number.isFinite(quantity) && quantity <= 1)} onClick={() => setQuantityInput(String(validQuantity ? quantity - 1 : 1))} className="focus-ring grid w-11 place-items-center rounded-s-md disabled:cursor-not-allowed disabled:opacity-40"><Minus size={16} aria-hidden="true" /></button>
          <input id={quantityId} name="quantity" type="number" min={1} max={Math.max(1, max)} step={1} disabled={comingSoon} value={quantityInput} onChange={event => setQuantityInput(event.target.value)} className="focus-ring w-12 min-w-0 border-0 bg-transparent p-0 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
          <button type="button" aria-label="Increase quantity" disabled={pending || status !== "available" || (Number.isFinite(quantity) && quantity >= max)} onClick={() => setQuantityInput(String(validQuantity ? quantity + 1 : 1))} className="focus-ring grid w-11 place-items-center rounded-e-md disabled:cursor-not-allowed disabled:opacity-40"><Plus size={16} aria-hidden="true" /></button>
        </div>
        <button ref={addButton} type="submit" name="add_to_cart" disabled={!purchasable || pending || !validQuantity} className="focus-ring min-h-14 min-w-36 flex-1 rounded-md bg-secondary-600 px-5 font-display font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{pending ? "Adding…" : comingSoon ? "Coming Soon" : status === "unavailable" ? "Unavailable" : preorder ? "Pre-order" : "Add to cart"}</button>
      </div>
    </div>
    {error && <p role="alert" className="text-sm font-semibold">{error}</p>}
    {!preview && <SaveToWishlistButton variantId={selectedId} />}
    {scrolledPastAdd && purchasable && <BottomDock aboveTabs>
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-semibold tabular-nums">{money(price!.calculated_amount!, price!.currency_code!)}</p>
        {(error || chosen) && <p className="truncate text-xs text-primary-100">{error || chosen}</p>}
      </div>
      <Button type="submit" className="shrink-0" loading={pending} disabled={pending || !validQuantity}>
        <ShoppingBag aria-hidden="true" className="size-4" />
        {pending ? "Adding…" : preorder ? "Pre-order" : "Add to cart"}
      </Button>
    </BottomDock>}
  </form>;
}
