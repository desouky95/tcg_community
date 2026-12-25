import { activePromotionBadges } from "../promotion-badges";

const promotion = (id: string, variants: string[], overrides = {}) => ({
  id, type: "standard", is_automatic: true, metadata: {},
  application_method: {
    type: "percentage", value: 10, target_type: "items",
    target_rules: [{ attribute: "items.variant_id", values: variants.map((value) => ({ value })) }],
  },
  ...overrides,
});
const code = { is_automatic: false, metadata: { show_on_storefront: true } };
const badgesFor = (promotions: unknown[]) =>
  activePromotionBadges({ resolve: () => ({ graph: async () => ({ data: promotions }) }) } as any);

test("marks a variant that also has an advertised code promotion, keeping the first badge", async () => {
  const badges = await badgesFor([promotion("1", ["both", "auto"]), promotion("2", ["both", "code"], code)]);
  expect(badges.get("both")).toMatchObject({ hasCode: true });
  expect(badges.get("both")?.requiresCode).toBeUndefined();
  expect(badges.get("auto")?.hasCode).toBeUndefined();
  expect(badges.get("code")).toMatchObject({ hasCode: true, requiresCode: true });
});

test("never exposes a private code promotion", async () => {
  const badges = await badgesFor([promotion("1", ["auto"]), promotion("2", ["auto", "private"], { is_automatic: false })]);
  expect(badges.get("auto")?.hasCode).toBeUndefined();
  expect(badges.has("private")).toBe(false);
});
