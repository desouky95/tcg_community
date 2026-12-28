"use client";

import dynamic from "next/dynamic";
import { Suspense, useState } from "react";
import { BrandLoader } from "@tcg/ui-web/components/primitives/brand-logo";
import { ToggleGroup } from "@tcg/ui-web/components/radix/toggle-group";
import { LayoutGrid, ListChecks } from "lucide-react";
import { useCart } from "../providers/CartProvider";
import { resizedImage } from "../lib/images";
import { MissingListGrid } from "./missing-list/grid-view";
import { SelectionDock, SelectionTray, type AddFailure } from "./missing-list/selection-tray";
import { maxQuantity, type CardPage, type MissingCard, type Selection, type SelectedCard } from "./missing-list/shared";

// Card grid is the default view; the numbers view loads when a shopper switches to it.
const MissingListNumbers = dynamic(() => import("./missing-list/numbers-view").then((module) => module.MissingListNumbers), {
  loading: () => <BrandLoader label="Loading numbers…" />,
});

type View = "grid" | "numbers";

export function MissingListCardSelector({
  productId,
  title,
  cover,
  description,
  firstPage,
  preview = false,
}: {
  productId: string;
  firstPage: Promise<CardPage | null>;
  title: string;
  cover?: string;
  description?: string;
  preview?: boolean;
}) {
  const { addMany, pending } = useCart();
  const [view, setView] = useState<View>("grid");
  const [selected, setSelected] = useState<Record<string, SelectedCard>>({});
  const [failures, setFailures] = useState<AddFailure[]>([]);
  const [addedCount, setAddedCount] = useState<number | null>(null);
  const selectedCards = Object.values(selected);

  function update(change: (next: Record<string, SelectedCard>) => void) {
    setAddedCount(null);
    setSelected((current) => {
      const next = { ...current };
      change(next);
      return next;
    });
  }

  const selection: Selection = {
    selected,
    toggle: (card, checked) =>
      update((next) => {
        if (checked) next[card.variantId] = { card, quantity: 1 };
        else delete next[card.variantId];
      }),
    setQuantity: (card, quantity) =>
      update((next) => {
        next[card.variantId] = { card, quantity: Math.max(1, Math.min(maxQuantity(card), quantity)) };
      }),
    selectMany: (items) =>
      update((next) => {
        for (const item of items) next[item.card.variantId] = item;
      }),
  };

  function remove(card: MissingCard) {
    selection.toggle(card, false);
    setFailures((current) => current.filter((failure) => failure.variantId !== card.variantId));
  }

  const onAdd = preview ? undefined : () => void addSelection();
  async function addSelection() {
    const outcome = await addMany(
      productId,
      selectedCards.map(({ card, quantity }) => ({ variantId: card.variantId, quantity })),
    );
    // Failed cards stay selected so the shopper can adjust and retry.
    setSelected((current) => {
      const next = { ...current };
      for (const variantId of outcome.addedVariantIds) delete next[variantId];
      return next;
    });
    setAddedCount(outcome.addedVariantIds.reduce((sum, id) => sum + (selected[id]?.quantity ?? 0), 0) || null);
    setFailures(
      outcome.failures.map(({ variantId, message }) => ({
        variantId,
        label: selected[variantId]?.card.number || "Card",
        message,
      })),
    );
  }

  return (
    <div className={`mt-8 ${selectedCards.length ? "pb-24 lg:pb-0" : ""}`}>
      <div className="grid grid-cols-[5.5rem_1fr] items-center gap-4 border-b border-wax-line pb-6 sm:grid-cols-[minmax(8rem,11rem)_1fr] sm:gap-8 sm:pb-8">
        {cover ? (
          <div className="aspect-square overflow-hidden rounded-xl bg-surface-well p-2 sm:p-4">
            <img {...resizedImage(cover, "(min-width: 640px) 176px, 88px")} alt="" className="h-full w-full object-contain" />
          </div>
        ) : (
          <div aria-hidden="true" />
        )}
        <div className="min-w-0">
          <h1 className="font-display text-xl font-semibold leading-tight sm:text-3xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-ink-muted sm:text-base">
            Pick the stickers you’re missing, set quantities, then add them together.
          </p>
        </div>
        {description && (
          <p className="col-span-2 whitespace-pre-line leading-relaxed text-brand-ink-muted sm:col-start-2 sm:col-end-3">{description}</p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p id="view-label" className="font-display text-sm font-semibold text-brand-ink-muted">How do you want to pick?</p>
        <ToggleGroup.Root
          type="single"
          value={view}
          onValueChange={(next) => next && setView(next as View)}
          aria-labelledby="view-label"
          className="inline-flex rounded-md border border-wax-line bg-card p-1"
        >
          <ToggleGroup.Item value="grid" className="min-h-11 gap-2">
            <LayoutGrid aria-hidden="true" className="size-4" /> Card grid
          </ToggleGroup.Item>
          <ToggleGroup.Item value="numbers" className="min-h-11 gap-2">
            <ListChecks aria-hidden="true" className="size-4" /> Enter numbers
          </ToggleGroup.Item>
        </ToggleGroup.Root>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        {view === "grid" ? (
          <Suspense fallback={<BrandLoader label="Loading cards…" />}>
            <MissingListGrid productId={productId} selection={selection} firstPage={firstPage} />
          </Suspense>
        ) : (
          <MissingListNumbers productId={productId} selection={selection} />
        )}
        <SelectionTray
          items={selectedCards}
          failures={failures}
          addedCount={addedCount}
          pending={pending}
          onQuantity={selection.setQuantity}
          onRemove={remove}
          onAdd={onAdd}
        />
      </div>
      <SelectionDock items={selectedCards} pending={pending} onAdd={onAdd} />
    </div>
  );
}
