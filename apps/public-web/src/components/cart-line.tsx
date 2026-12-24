import type { HttpTypes } from "@medusajs/types";
import { Minus, Plus, Trash2 } from "lucide-react";
import { resizedImage } from "../lib/images";
import { money } from "./sale-price";

const control =
  "focus-ring grid size-11 shrink-0 place-items-center rounded-md aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

export const cartLineName = (item: HttpTypes.StoreCartLineItem) =>
  item.product_title || item.title;

/** One cart drawer row. Controls use aria-disabled, because a natively disabled button drops keyboard focus. */
export function CartLine({
  item,
  currency,
  showVariant,
  pending,
  onQuantity,
  onRemove,
}: {
  item: HttpTypes.StoreCartLineItem;
  currency?: string;
  showVariant: boolean;
  pending: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: (row: HTMLLIElement | null) => void;
}) {
  const name = cartLineName(item);
  const cannotDecrease = pending || item.quantity <= 1;
  const cannotIncrease = pending || item.quantity >= 99;
  return (
    <li
      tabIndex={-1}
      className="focus-ring flex flex-wrap gap-x-4 gap-y-3 border-b border-wax-line pb-5"
    >
      {item.thumbnail && (
        <img
          {...resizedImage(item.thumbnail, "80px")}
          alt=""
          className="size-20 shrink-0 rounded-md bg-surface-well object-contain"
        />
      )}
      {/* The minimum width drops the title below the image when text is enlarged. */}
      <div className="min-w-32 flex-1 wrap-break-word">
        <p className="font-display font-semibold">{name}</p>
        {item.variant_title && showVariant && (
          <p className="mt-1 text-sm text-wax-muted">{item.variant_title}</p>
        )}
      </div>
      <div className="flex w-full flex-wrap items-center gap-x-1 gap-y-2">
        <div className="flex items-center rounded-md border border-wax-line">
          <button
            type="button"
            aria-label={`Decrease quantity of ${name}`}
            aria-disabled={cannotDecrease}
            className={control}
            onClick={() => {
              if (!cannotDecrease) onQuantity(item.quantity - 1);
            }}
          >
            <Minus aria-hidden="true" className="size-4" />
          </button>
          <span
            className="min-w-8 text-center tabular-nums"
            aria-label={`Quantity: ${item.quantity}`}
          >
            {item.quantity}
          </span>
          <button
            type="button"
            aria-label={`Increase quantity of ${name}`}
            aria-disabled={cannotIncrease}
            className={control}
            onClick={() => {
              if (!cannotIncrease) onQuantity(item.quantity + 1);
            }}
          >
            <Plus aria-hidden="true" className="size-4" />
          </button>
        </div>
        <button
          type="button"
          aria-label={`Remove ${name} from cart`}
          aria-disabled={pending}
          className={control}
          onClick={(event) => {
            if (!pending) onRemove(event.currentTarget.closest("li"));
          }}
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
        {item.unit_price != null && currency && (
          <span className="ms-auto text-sm font-semibold tabular-nums">
            {/* Store carts don't return items.total; matches the Subtotal row like checkout does. */}
            {money(item.unit_price * item.quantity, currency)}
          </span>
        )}
      </div>
    </li>
  );
}
