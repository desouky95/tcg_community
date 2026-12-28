"use client";

import { ProductCarousel } from "@tcg/ui-web/components/patterns/product-carousel";
import { Slider } from "@tcg/ui-web/components/radix/slider";
import { ToggleGroup } from "@tcg/ui-web/components/radix/toggle-group";
import { useState, type ReactNode } from "react";
import { railLabels } from "./shared";

type Item = { key: string; price: number; node: ReactNode };

/** Filters already-rendered gift cards by price; the slider and presets set one budget. */
export function BudgetFilter({ label, presets, items, locale }: { label: string; presets: number[]; items: Item[]; locale: "en" | "ar" }) {
  const ar = locale === "ar";
  const highest = Math.max(...presets, ...items.map((item) => (Number.isFinite(item.price) ? item.price : 0)));
  const [budget, setBudget] = useState(presets[Math.min(1, presets.length - 1)] ?? highest);
  const money = (n: number) => new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);
  const count = (n: number) => new Intl.NumberFormat(ar ? "ar-EG" : "en-EG").format(n);
  const shown = items.filter((item) => item.price <= budget);
  return (
    <div>
      <div className="mb-8 grid items-center gap-6 min-[900px]:grid-cols-[auto_1fr]">
        <p className="min-w-[7ch] font-display text-[clamp(2rem,4vw,3rem)] leading-none font-bold tracking-[-0.03em] tabular-nums" aria-live="polite">
          <small className="mb-1.5 block font-sans text-sm font-medium tracking-normal text-brand-ink-muted">{ar ? "حتى" : "Up to"}</small>
          {money(budget)}
        </p>
        <div>
          <Slider
            min={0}
            max={highest}
            step={50}
            value={[budget]}
            onValueChange={([value]) => setBudget(value)}
            thumbLabel={ar ? "الميزانية بالجنيه" : "Budget in EGP"}
            dir={ar ? "rtl" : "ltr"}
            className="h-8"
          />
          <ToggleGroup.Root
            type="single"
            value={String(budget)}
            onValueChange={(value) => value && setBudget(Number(value))}
            dir={ar ? "rtl" : "ltr"}
            aria-label={ar ? "ميزانيات مقترحة" : "Suggested budgets"}
            className="mt-2 flex flex-wrap gap-2"
          >
            {presets.map((preset) => (
              <ToggleGroup.Item key={preset} value={String(preset)} className="min-h-11 rounded-lg border border-divider-300 bg-card font-medium text-brand-ink hover:text-accent-600 data-[state=on]:border-primary-500 data-[state=on]:hover:text-background">
                {ar ? `أقل من ${count(preset)}` : `Under ${count(preset)}`}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>
        </div>
      </div>
      {shown.length ? (
        <ProductCarousel label={label} {...railLabels({ locale })}>
          {shown.map((item) => <div key={item.key} className="h-full">{item.node}</div>)}
        </ProductCarousel>
      ) : (
        <p className="text-brand-ink-muted">{ar ? "لا شيء بهذا السعر حاليًا. جرّب ميزانية أعلى." : "Nothing at that price yet. Try a higher budget."}</p>
      )}
    </div>
  );
}
