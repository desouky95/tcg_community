"use client";

import { Minus, Plus } from "lucide-react";
import type { PromotionBadge } from "../sale-price";

export type MissingCard = {
  variantId: string;
  number: string;
  name: string;
  image: string | null;
  price: number | null;
  /** Price before a sale price list, when one applies. */
  originalPrice?: number | null;
  /** Live automatic promotion on this card. */
  promotion?: PromotionBadge | null;
  currencyCode: string;
  availableQuantity: number;
  /** Checklist section from the card catalog, e.g. "Mexico" or "Stadiums". */
  section?: string | null;
  /** Checklist card type, e.g. "Base" or "Insert". */
  type?: string | null;
};
export type CardPage = { cards: MissingCard[]; total: number; page: number; limit: number; kind?: "sticker" | "card" };
export type SelectedCard = { card: MissingCard; quantity: number };

export type Selection = {
  selected: Record<string, SelectedCard>;
  toggle: (card: MissingCard, checked: boolean) => void;
  setQuantity: (card: MissingCard, quantity: number) => void;
  selectMany: (items: SelectedCard[]) => void;
};

export const LOW_STOCK = 3;

export const maxQuantity = (card: MissingCard) => Math.min(card.availableQuantity, 99);
export const isAvailable = (card: MissingCard) => card.availableQuantity > 0 && card.price !== null;
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function formatMoney(amount: number, currencyCode: string) {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: currencyCode.toUpperCase(),
    maximumFractionDigits: 2,
  }).format(amount);
}

export function cardsUrl(productId: string, params: Record<string, string>) {
  return `/api/missing-lists/${encodeURIComponent(productId)}/cards?${new URLSearchParams(params)}`;
}

export function StockNote({ card }: { card: MissingCard }) {
  if (card.availableQuantity <= 0) return <span className="text-sm font-semibold text-primary-400">Sold out</span>;
  if (card.price === null) return <span className="text-sm font-semibold text-primary-400">Price unavailable</span>;
  return card.availableQuantity <= LOW_STOCK ? (
    <span className="text-sm font-semibold text-warning-600">Only {card.availableQuantity} left</span>
  ) : (
    <span className="text-sm text-primary-400">In stock</span>
  );
}

export function QuantityStepper({
  card,
  quantity,
  onChange,
  className = "",
}: {
  card: MissingCard;
  quantity: number;
  onChange: (quantity: number) => void;
  className?: string;
}) {
  const label = `${card.number} ${card.name}`.trim();
  return (
    <div role="group" aria-label={`Quantity for ${label}`} className={`flex h-11 shrink-0 items-center rounded-md border border-wax-line bg-white text-primary-500 ${className}`}>
      <button type="button" className="focus-ring grid size-11 place-items-center rounded-s-md disabled:opacity-35" aria-label={`Decrease ${label}`} disabled={quantity <= 1} onClick={() => onChange(quantity - 1)}>
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <span className="min-w-6 text-center text-sm font-bold tabular-nums">{quantity}</span>
      <button type="button" className="focus-ring grid size-11 place-items-center rounded-e-md disabled:opacity-35" aria-label={`Increase ${label}`} disabled={quantity >= maxQuantity(card)} onClick={() => onChange(quantity + 1)}>
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
