"use client";

import { Button } from "@tcg/ui-web";
import { ShoppingBag, X } from "lucide-react";
import { CardThumb, formatMoney, formatPrice, plural, QuantityStepper, SectionTag, type MissingCard, type SelectedCard } from "./shared";

export type AddFailure = { variantId: string; label: string; message: string };

type TrayProps = {
  items: SelectedCard[];
  failures: AddFailure[];
  addedCount: number | null;
  pending: boolean;
  onQuantity: (card: MissingCard, quantity: number) => void;
  onRemove: (card: MissingCard) => void;
  /** Omitted to disable adding (draft previews). */
  onAdd?: () => void;
};

export function selectionTotals(items: SelectedCard[]) {
  return {
    stickers: items.reduce((sum, item) => sum + item.quantity, 0),
    total: items.reduce((sum, item) => sum + (item.card.price ?? 0) * item.quantity, 0),
    currencyCode: items[0]?.card.currencyCode ?? "egp",
  };
}

function AddButton({ stickers, pending, onAdd, short = false, className = "" }: { stickers: number; pending: boolean; onAdd?: () => void; short?: boolean; className?: string }) {
  return (
    <Button className={className} loading={pending} disabled={!onAdd || !stickers || pending} onClick={onAdd}>
      <ShoppingBag aria-hidden="true" className="size-4" />
      {pending ? "Adding…" : stickers && !short ? `Add ${plural(stickers, "sticker")} to cart` : "Add to cart"}
    </Button>
  );
}

export function SelectionTray({ items, failures, addedCount, pending, onQuantity, onRemove, onAdd }: TrayProps) {
  const { stickers, total, currencyCode } = selectionTotals(items);
  return (
    <aside id="selection-summary" aria-labelledby="selection-summary-heading" className="scroll-mt-24 lg:sticky lg:top-6">
      <div className="overflow-hidden rounded-xl border border-wax-line bg-card">
        <div className="bg-primary-500 px-5 py-5 text-primary-50">
          <h2 id="selection-summary-heading" className="font-display text-xl font-semibold">Your selection</h2>
          <p className="mt-1 text-sm text-primary-100">
            {items.length ? `${plural(stickers, "sticker")} · ${plural(items.length, "number")}` : "Nothing picked yet"}
          </p>
        </div>

        {items.length ? (
          // Desktop keeps the tray beside the album, so only there does the list scroll on its own.
          <ul className="lg:max-h-[26rem] lg:overflow-auto">
            {items.map(({ card, quantity }) => (
              <li key={card.variantId} className="flex gap-3 border-b border-wax-line py-3 ps-5 pe-2">
                <CardThumb card={card} sizes="40px" className="h-[3.375rem] w-10 text-[0.625rem]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-1">
                    <p className="line-clamp-2 min-w-0 flex-1 pt-0.5 text-sm font-bold leading-snug">
                      <span className="font-display tabular-nums">{card.number}</span> · {card.name || "Untitled card"}
                    </p>
                    <button type="button" onClick={() => onRemove(card)} aria-label={`Remove ${card.number} ${card.name}`} className="focus-ring -mt-2.5 grid size-11 shrink-0 place-items-center rounded-md text-brand-ink-muted hover:text-brand-ink">
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs tabular-nums text-brand-ink-muted">
                    <SectionTag section={card.section} />
                    <span>{card.price === null ? "Price unavailable" : `${formatPrice(card.price, card.currencyCode)} each`}</span>
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-3 pe-3">
                    <QuantityStepper card={card} quantity={quantity} onChange={(next) => onQuantity(card, next)} />
                    <span className="font-display font-semibold tabular-nums">
                      {card.price === null ? "—" : formatPrice(card.price * quantity, card.currencyCode)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-b border-wax-line px-5 py-4 text-sm text-brand-ink-muted">
            Pick stickers from the grid, or paste the numbers you’re missing.
          </p>
        )}

        <div className="px-5 pb-5 pt-4">
          {(failures.length > 0 || addedCount) && (
            <div role="status" className="mb-4 rounded-lg border border-wax-line bg-surface-sunken p-3 text-sm">
              {addedCount ? <p className="font-semibold">{plural(addedCount, "sticker")} added to your cart.</p> : null}
              {failures.length > 0 && (
                <>
                  <p className="font-semibold text-danger-600">{plural(failures.length, "sticker")} couldn’t be added:</p>
                  <ul className="mt-2 space-y-1.5">
                    {failures.map((failure) => (
                      <li key={failure.variantId}>
                        <span className="font-semibold">{failure.label}</span> — {failure.message}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          <p className="mb-4 flex justify-between font-display font-semibold">
            <span>Estimated total</span>
            <span className="tabular-nums">{formatMoney(total, currencyCode)}</span>
          </p>
          <AddButton className="w-full" stickers={stickers} pending={pending} onAdd={onAdd} />
        </div>
      </div>
    </aside>
  );
}

/** Mobile-only bar so the total and the add action stay in reach while browsing. */
export function SelectionDock({ items, pending, onAdd }: Pick<TrayProps, "items" | "pending" | "onAdd">) {
  const { stickers, total, currencyCode } = selectionTotals(items);
  if (!items.length) return null;
  return (
    <div data-selection-dock className="fixed inset-x-0 bottom-0 z-40 rounded-t-xl bg-primary-500 px-4 py-3 text-primary-50 shadow-pop pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex shrink-0">
          {items.slice(0, 3).map(({ card }) => (
            <CardThumb key={card.variantId} card={card} sizes="24px" className="-ms-2 h-8 w-6 text-[0.625rem] ring-2 ring-brand-ink first:ms-0" />
          ))}
        </span>
        <a href="#selection-summary" className="focus-ring min-w-0 flex-1 rounded-md">
          <span className="block font-display font-semibold tabular-nums">
            {plural(stickers, "sticker")} · {formatMoney(total, currencyCode)}
          </span>
          <span className="block text-xs text-primary-100">Review selection</span>
        </a>
        <AddButton short stickers={stickers} pending={pending} onAdd={onAdd} className="shrink-0" />
      </div>
    </div>
  );
}
