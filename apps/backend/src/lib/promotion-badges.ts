import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

type PromotionBadge = {
  label: string;
  registeredOnly: boolean;
  endsAt: string | null;
};

type Rule = { attribute?: string | null; values?: { value?: string | null }[] | null } | null;
const values = (rules: Rule[] | null | undefined, attribute: string) =>
  (rules ?? []).filter((rule) => rule?.attribute === attribute).flatMap((rule) => (rule!.values ?? []).map((v) => String(v.value)));

function label(method: any, type: string) {
  if (type === "buyget") return `Buy ${method.buy_rules_min_quantity ?? 1}, get ${method.apply_to_quantity ?? 1}`;
  const value = Number(method.value);
  if (method.type === "percentage") return `${value}% off`;
  return `${String(method.currency_code ?? "").toUpperCase()} ${value} off`.trim();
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
 * Variant ID → badge for live automatic promotions limited to chosen cards (CAT-018 rule).
 * Code promotions stay unadvertised so private codes are not revealed.
 */
export async function activePromotionBadges(scope: MedusaContainer) {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "promotion",
    fields: [
      "id", "type", "is_automatic", "limit", "used",
      "rules.attribute", "rules.values.value",
      "campaign.starts_at", "campaign.ends_at", "campaign.budget.type", "campaign.budget.limit", "campaign.budget.used",
      "application_method.type", "application_method.value", "application_method.currency_code", "application_method.target_type",
      "application_method.buy_rules_min_quantity", "application_method.apply_to_quantity",
      "application_method.buy_rules.id",
      "application_method.target_rules.attribute", "application_method.target_rules.values.value",
    ],
    filters: { status: "active", is_automatic: true },
    pagination: { take: 200, skip: 0 },
  });
  const now = Date.now();
  const badges = new Map<string, PromotionBadge>();
  for (const promotion of data as any[]) {
    const { campaign, application_method: method } = promotion;
    if (method?.target_type !== "items" || !isLive(promotion, now)) continue;
    // Medusa never applies Buy X Get Y without buy rules, so don't advertise it.
    if (promotion.type === "buyget" && !method.buy_rules?.length) continue;
    const badge: PromotionBadge = {
      label: label(method, promotion.type),
      registeredOnly: values(promotion.rules, "customer.has_account").includes("true"),
      endsAt: campaign?.ends_at ? new Date(campaign.ends_at).toISOString() : null,
    };
    for (const id of values(method.target_rules, "items.variant_id")) if (!badges.has(id)) badges.set(id, badge);
  }
  return badges;
}
