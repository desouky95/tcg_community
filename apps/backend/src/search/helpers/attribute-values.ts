export type ProductAttributeValueRow = {
  value?: string | null;
  attribute?: { handle?: string | null } | null;
} | null;

/** `"<attribute handle>:<value>"` entries, e.g. `["team:Liverpool", "season:2025/26"]`. */
export function toAttributeValues(rows: ProductAttributeValueRow[] | null | undefined): string[] {
  return Array.from(
    new Set(
      (rows ?? []).flatMap((row) => {
        const handle = row?.attribute?.handle?.trim();
        const value = row?.value?.trim();
        return handle && value ? [`${handle}:${value}`] : [];
      }),
    ),
  );
}

const RELEASE_TYPES = ["Pre-order", "Coming Soon"];

/** The product type alone decides `release`, so menu links (`attr=release:Pre-order`) never go stale. */
export function withRelease(attributes: string[], type?: string): string[] {
  const rest = attributes.filter((item) => !item.startsWith("release:"));
  return type && RELEASE_TYPES.includes(type) ? [...rest, `release:${type}`] : rest;
}
