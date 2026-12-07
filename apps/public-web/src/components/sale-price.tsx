export type PromotionBadge = { label: string; registeredOnly: boolean; endsAt: string | null };

export const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);

export const badgeText = (badge: PromotionBadge, withEnd = false) =>
  [
    badge.label,
    badge.registeredOnly && "Members only",
    withEnd && badge.endsAt && `Ends ${new Date(badge.endsAt).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "Africa/Cairo" })}`,
  ].filter(Boolean).join(" · ");

/** Price with the pre-sale price struck through and an optional promotion label. */
export function SalePrice({ price, was, badge, withEnd }: { price: string; was?: string | null; badge?: PromotionBadge | null; withEnd?: boolean }) {
  return <>
    {badge && <span className="mb-1 block w-fit rounded-md bg-accent-500 px-2 py-0.5 font-sans text-xs font-bold text-white">{badgeText(badge, withEnd)}</span>}
    {was && <s className="me-2 text-[0.85em] font-normal text-primary-400"><span className="sr-only">Was </span>{was}</s>}
    {was && <span className="sr-only">now </span>}
    {price}
  </>;
}
