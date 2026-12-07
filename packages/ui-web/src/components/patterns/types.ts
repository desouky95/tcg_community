import type { ComponentPropsWithoutRef, ComponentType } from "react";

export type LinkComponent = ComponentType<
  ComponentPropsWithoutRef<"a"> & {
    href: string;
    to?: string;
  }
>;

export type CatalogueChecklist = {
  id: string | number;
  name: string;
  year?: string | number | null;
  type?: string | null;
  totalCards?: number | null;
  cardsCount?: number | null;
  categoryId?: string | number | null;
  category?: { name?: string | null } | null;
  subcategory?: { name?: string | null } | null;
  coverImageUrl?: string | null;
};

export type MarketplaceListing = {
  id: string;
  title: string;
  set: string;
  seller: string;
  price: number;
  condition: string;
  image: string;
};

/** Card and list copy for checklist tiles; English by default, apps pass translations. */
export type ChecklistLabels = { cardSet: string; stickerSet: string; cards: string };
export const defaultChecklistLabels: ChecklistLabels = { cardSet: "Card set", stickerSet: "Sticker set", cards: "cards" };
