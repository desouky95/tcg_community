import type { HttpTypes } from "@medusajs/types";

const destinations = {
  new: ["New Releases", "أحدث الإصدارات"],
  collections: ["Collections", "المجموعات"],
  missing: ["Missing Lists", "القوائم الناقصة"],
  "missing-cards": ["Missing Cards", "البطاقات الناقصة"],
  "missing-stickers": ["Missing Stickers", "الملصقات الناقصة"],
  upcoming: ["Upcoming Releases", "الإصدارات القادمة"],
  offers: ["Offers", "العروض"],
} as const;

export type BrowseDestination = keyof typeof destinations;

export function browseDestination(key: string): BrowseDestination | undefined {
  if (
    key === "new.latest-arrivals" ||
    key === "new.latest-arrivals.all-new-releases"
  )
    return "new";
  return Object.hasOwn(destinations, key)
    ? (key as BrowseDestination)
    : undefined;
}

export function browseTitle(
  destination: BrowseDestination,
  locale: "ar" | "en",
) {
  return destinations[destination][locale === "ar" ? 1 : 0];
}

export function productMatchesDestination(
  product: HttpTypes.StoreProduct,
  destination: BrowseDestination,
  releaseCutoff: number,
  categoryValues: ReadonlyMap<string, string[]>,
) {
  const type = product.type?.value;
  const upcoming = type === "Coming Soon" || type === "Pre-order";

  switch (destination) {
    case "new":
      return !upcoming && Date.parse(product.created_at ?? "") >= releaseCutoff;
    case "collections":
      return Boolean(product.collection_id);
    case "upcoming":
      return upcoming;
    case "offers":
      return Boolean(
        product.variants?.some(
          ({ calculated_price: price }) =>
            price?.calculated_amount != null &&
            price.original_amount != null &&
            price.calculated_amount < price.original_amount,
        ),
      );
  }

  if (product.metadata?.type !== "missing_list") return false;
  if (destination === "missing") return true;
  const signals = [
    product.title,
    product.metadata.format,
    product.metadata.card_type,
    product.metadata.catalog_collection_name,
    ...(product.categories ?? []).flatMap(
      (category) =>
        categoryValues.get(category.id) ?? [category.name, category.handle],
    ),
  ];
  const sticker = signals.some(
    (value) =>
      typeof value === "string" && /\bstickers?\b|ملصقات?/i.test(value),
  );
  return (destination === "missing-stickers") === sticker;
}
