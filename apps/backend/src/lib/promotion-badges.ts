import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

type PromotionBadge = {
  label: string;
  registeredOnly: boolean;
  endsAt: string | null;
  /** Code promotion: the shopper must enter a code at checkout. The code itself is never sent. */
  requiresCode?: boolean;
  /** Some live advertised promotion on the variant needs a code, even when the badge shows another one. */
  hasCode?: boolean;
  role?: "buy" | "gift" | "both";
};

type Rule = { attribute?: string | null; values?: { value?: string | null }[] | null } | null;
const values = (rules: Rule[] | null | undefined, attribute: string) =>
  (rules ?? []).filter((rule) => rule?.attribute === attribute).flatMap((rule) => (rule!.values ?? []).map((v) => String(v.value)));

const enabled = (value: unknown) => value === true || value === "true";

function label(method: any, type: string, partialGifts: boolean) {
  if (type === "buyget") {
    const quantity = method.apply_to_quantity ?? 1;
    const reward = Number(method.value) === 100 && method.type === "percentage" ? " free" : "";
    return `Buy ${method.buy_rules_min_quantity ?? 1}, get ${partialGifts ? "up to " : ""}${quantity}${reward}`;
  }
  const value = Number(method.value);
  if (method.type === "percentage") return `${value}% off`;
  return `${String(method.currency_code ?? "").toUpperCase()} ${value} off`.trim();
}

/** Variants of products directly in these categories, as Medusa's `items.product.categories.id` rule matches cart items. */
async function categoryVariantIds(query: any, categoryIds: string[]) {
  if (!categoryIds.length) return [];
  const { data } = await query.graph({ entity: "product", fields: ["variants.id"], filters: { categories: { id: categoryIds } } });
  return (data as any[]).flatMap((product) => (product.variants ?? []).map((variant: { id: string }) => variant.id));
}

/** Inside campaign dates, under the promotion limit and under a shared usage/spend budget. */
function isLive(promotion: any, now: number) {
  const { campaign } = promotion;
  const budget = campaign?.budget;
  if (campaign?.starts_at && new Date(campaign.starts_at).getTime() > now) return false;
  if (campaign?.ends_at && new Date(campaign.ends_at).getTime() <= now) return false;
  if (typeof promotion.limit === "number" && (promotion.used ?? 0) >= promotion.limit) return false;
  // Per-customer budgets (use_by_attribute) can't be judged without the shopper, so they stay advertised.
  return !(budget?.limit != null && ["usage", "spend"].includes(budget.type) && Number(budget.used ?? 0) >= Number(budget.limit));
}

/**
 * Variant ID → badge for live automatic and explicitly featured promotions.
 * Badge data never includes the promotion code.
 */
// fallow-ignore-next-line complexity
export async function activePromotionBadges(scope: MedusaContainer, showCardRoles = false) {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY);
  const badges = new Map<string, PromotionBadge>();
  const now = Date.now();
  const pageSize = 200;
  // shortcut: scans every active promotion, private codes included; filter in SQL if single-use codes reach thousands.

  for (let skip = 0; ; skip += pageSize) {
    const { data } = await query.graph({
      entity: "promotion",
      fields: [
        "id", "type", "is_automatic", "metadata", "limit", "used",
        "rules.attribute", "rules.values.value",
        "campaign.starts_at", "campaign.ends_at", "campaign.budget.type", "campaign.budget.limit", "campaign.budget.used",
        "application_method.type", "application_method.value", "application_method.currency_code", "application_method.target_type",
        "application_method.buy_rules_min_quantity", "application_method.apply_to_quantity",
        "application_method.target_rules.attribute", "application_method.target_rules.values.value",
        "application_method.buy_rules.attribute", "application_method.buy_rules.values.value",
      ],
      filters: { status: "active" },
      pagination: { take: pageSize, skip, order: { id: "ASC" } },
    });
    for (const promotion of data as any[]) {
      const { campaign, application_method: method, metadata } = promotion;
      if (!promotion.is_automatic && !enabled(metadata?.show_on_storefront)) continue;
      if (method?.target_type !== "items" || !isLive(promotion, now)) continue;
      // Medusa never applies Buy X Get Y without buy rules, so don't advertise it.
      if (promotion.type === "buyget" && !method.buy_rules?.length) continue;

      const badge: PromotionBadge = {
        label: label(method, promotion.type, enabled(metadata?.allow_partial_gifts)),
        registeredOnly: values(promotion.rules, "customer.has_account").includes("true"),
        endsAt: campaign?.ends_at ? new Date(campaign.ends_at).toISOString() : null,
        ...(!promotion.is_automatic && { requiresCode: true, hasCode: true }),
      };
      const targetIds = new Set([
        ...values(method.target_rules, "items.variant_id"),
        ...await categoryVariantIds(query, values(method.target_rules, "items.product.categories.id")),
      ]);
      const withRoles = showCardRoles && promotion.type === "buyget";
      const buyIds = new Set(withRoles ? values(method.buy_rules, "items.variant_id") : []);
      for (const id of new Set([...targetIds, ...buyIds])) {
        const shown = badges.get(id);
        if (shown) {
          if (badge.hasCode && !shown.hasCode) badges.set(id, { ...shown, hasCode: true });
          continue;
        }
        const role = targetIds.has(id) ? (buyIds.has(id) ? "both" : "gift") : "buy";
        badges.set(id, withRoles ? { ...badge, role } : badge);
      }
    }
    if (data.length < pageSize) break;
  }
  return badges;
}
