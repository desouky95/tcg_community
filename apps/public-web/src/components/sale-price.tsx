export type PromotionBadge = { label: string; registeredOnly: boolean; endsAt: string | null; requiresCode?: boolean; hasCode?: boolean; role?: "buy" | "gift" | "both" };

const roleLabels = { buy: "Qualifying purchase", gift: "Eligible gift", both: "Purchase or gift" };
const compactLabels = { buy: "Buy", gift: "Gift", both: "Buy / Gift" };

export const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);

export const badgeText = (badge: PromotionBadge, withEnd = false) =>
  [
    badge.role && roleLabels[badge.role],
    badge.label,
    badge.requiresCode && "With code",
    badge.registeredOnly && "Members only",
    withEnd && badge.endsAt && `Ends ${new Date(badge.endsAt).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "Africa/Cairo" })}`,
  ].filter(Boolean).join(" · ");

export function PromotionLabel({ badge, compact, withEnd }: { badge: PromotionBadge; compact?: boolean; withEnd?: boolean }) {
  const text = badgeText(badge, withEnd);
  const role = badge.role && compactLabels[badge.role];
  return <span className={compact ? "inline-flex" : "mb-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5"}>
    <span
      title={compact ? text : undefined}
      className={`max-w-full rounded-sm bg-accent-100 py-px font-sans font-semibold leading-tight text-accent-800 ${compact ? "px-1 text-[0.625rem]" : "px-1.5 text-[0.6875rem]"}`}
    >
      {role ?? (compact ? badge.label : text)}
      {compact && <span className="sr-only"> · {text}</span>}
    </span>
    {!compact && role && <span className="text-[0.6875rem] font-medium leading-tight text-brand-ink">
      {badgeText({ ...badge, role: undefined }, withEnd)}
    </span>}
  </span>;
}

/** Price with the pre-sale price struck through and an optional promotion label. */
export function SalePrice({ price, was, badge, withEnd }: { price: string; was?: string | null; badge?: PromotionBadge | null; withEnd?: boolean }) {
  return <>
    {badge && <PromotionLabel badge={badge} withEnd={withEnd} />}
    {/* Inline-block amounts: narrow cards wrap between the prices, not inside one. */}
    {was && <s className="me-2 inline-block text-[0.85em] font-normal text-brand-ink-muted"><span className="sr-only">Was </span>{was}</s>}
    {was && <span className="sr-only">now </span>}
    <span className="inline-block">{price}</span>
  </>;
}
