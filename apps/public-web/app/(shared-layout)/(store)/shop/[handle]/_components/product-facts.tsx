import Link from "next/link";
import type { HttpTypes } from "@medusajs/types";
import { productFacts } from "#lib/catalog/product-facts";

const filterHref = (handle: string, value: string) => `/shop?${new URLSearchParams({ attr: `${handle}:${value}` })}`;

/** Autograph, Numbered and other card characteristics, shown under the title. */
export function TraitBadges({ product }: { product: HttpTypes.StoreProduct }) {
  const traits = productFacts(product).find(({ handle }) => handle === "trait")?.values;
  if (!traits) return null;
  return (
    <ul aria-label="Card characteristics" className="mt-4 flex flex-wrap gap-x-2 gap-y-3">
      {traits.map((trait) => (
        <li key={trait}>
          <Link
            href={filterHref("trait", trait)}
            // The badge stays 32px tall; the pseudo-element extends its tap area to 44px.
            className="focus-ring relative inline-flex min-h-8 after:absolute after:inset-x-0 after:-inset-y-1.5 items-center rounded-sm border border-status-info-border bg-status-info-bg px-3 font-display text-[0.8125rem] font-semibold text-status-info-fg underline-offset-4 hover:underline"
          >
            {trait}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ProductFacts({ product }: { product: HttpTypes.StoreProduct }) {
  const facts = productFacts(product).filter(({ handle }) => handle !== "trait");
  if (!facts.length) return null;
  const single = product.categories?.some(({ handle }) => handle.endsWith("singles"));
  return (
    <section aria-labelledby="product-facts" className="mt-8 border-t border-wax-line pt-7">
      <h2 id="product-facts" className="font-display text-lg font-semibold">{single ? "Card details" : "Product details"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Choose a detail to see more like it.</p>
      <dl className="mt-4 divide-y divide-wax-line">
        {facts.map(({ handle, label, values }) => (
          <div key={handle} className="grid grid-cols-[6.5rem_1fr] items-baseline gap-4 sm:grid-cols-[2fr_5fr]">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="flex min-w-0 flex-wrap gap-x-5 font-semibold tabular-nums">
              {values.map((value) => (
                <Link
                  key={value}
                  href={filterHref(handle, value)}
                  className="focus-ring inline-flex min-h-11 items-center rounded-sm underline decoration-control-line decoration-1 underline-offset-4 transition-colors wrap-anywhere hover:text-accent-600 hover:decoration-current motion-reduce:transition-none"
                >
                  {value}
                </Link>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
