import type { HttpTypes } from "@medusajs/types";

export type AttributeValue = { value: string; attribute?: { handle: string; label: string; rank: number } | null };

export type ProductFact = { handle: string; label: string; values: string[] };

/** Selling attributes, not facts about the item. */
const HIDDEN = new Set(["release", "deal"]);

/** The product's attribute values grouped by attribute, in the order admins set. */
export function productFacts(product: HttpTypes.StoreProduct): ProductFact[] {
  const links = (product as { product_attribute_values?: (AttributeValue | null)[] | null }).product_attribute_values;
  const facts = new Map<string, ProductFact & { rank: number }>();
  for (const link of links ?? []) {
    if (!link?.value || !link.attribute || HIDDEN.has(link.attribute.handle)) continue;
    const { handle, label, rank } = link.attribute;
    const fact = facts.get(handle) ?? { handle, label, rank, values: [] };
    fact.values.push(link.value);
    facts.set(handle, fact);
  }
  return [...facts.values()].sort((a, b) => a.rank - b.rank).map(({ handle, label, values }) => ({ handle, label, values }));
}

/** The facts as schema.org Product properties and offer condition. */
export function factsJsonLd(product: HttpTypes.StoreProduct) {
  const facts = productFacts(product);
  // Any grade on the card scale is a card out of its pack, which Google counts as used. Sealed products are new.
  const condition = facts.find(({ handle }) => handle === "condition")?.values[0] ?? "New";
  return {
    itemCondition: `https://schema.org/${condition.toLowerCase() === "new" ? "New" : "Used"}Condition`,
    additionalProperty: facts.map(({ label, values }) => ({ "@type": "PropertyValue", name: label, value: values.join(", ") })),
  };
}
