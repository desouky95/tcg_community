import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  categories: vi.fn(),
  collections: vi.fn(),
  products: vi.fn(),
  content: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
vi.mock("../src/lib/clients/medusa", () => ({
  sdk: {
    client: { fetch: mocks.content },
    store: {
      category: { list: mocks.categories },
      collection: { list: mocks.collections },
      product: { list: mocks.products },
    },
  },
}));
import { getShopNavigation } from "../src/lib/catalog/shop-navigation.server.ts";
import { getStorefrontNavigation } from "../src/lib/catalog/storefront-navigation.server.ts";
import {
  browseDestination,
  productMatchesDestination,
} from "../src/lib/catalog/navigation-destinations.ts";

describe("shop navigation data", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.categories.mockResolvedValue({ product_categories: [], count: 0 });
    mocks.collections.mockResolvedValue({ collections: [], count: 0 });
  });
  it("maps parent and nested categories and validates feature images", async () => {
    let query;
    mocks.categories.mockImplementation(async (value) => {
      query = value;
      return {
        count: 2,
        product_categories: [
          {
            id: "a",
            name: "Cards",
            handle: "cards",
            parent_category_id: null,
            metadata: { image: "https://example.com/a.png" },
            category_children: [
              {
                id: "b",
                name: "Packs",
                handle: "packs",
                parent_category_id: "a",
                metadata: { image: "javascript:alert(1)" },
                category_children: [],
              },
            ],
          },
          { id: "b", name: "Packs", handle: "packs", parent_category_id: "a" },
        ],
      };
    });
    const result = await getShopNavigation();
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      href: "/categories/cards",
      image: "https://example.com/a.png",
      children: [{ href: "/categories/packs", image: undefined }],
    });
    expect(query).toEqual(
      expect.objectContaining({
        include_descendants_tree: true,
        fields: "*category_children,+metadata",
      }),
    );
  });
  it("keeps navigation usable when Medusa is unavailable", async () => {
    mocks.categories.mockRejectedValue(new Error("offline"));
    const result = await getShopNavigation();
    expect(result).toEqual([]);
  });
  it("uses the published document and resolves localized category and collection links from Medusa", async () => {
    const copy = { en: "Curated links", ar: "روابط مختارة" };
    mocks.content.mockResolvedValue({
      content_item: {
        body: JSON.stringify({
          links: [],
          sections: [
            {
              id: "custom",
              label: copy,
              groups: [
                {
                  label: copy,
                  items: [
                    { category: "cat_cards" },
                    { childrenOf: "cat_cards" },
                    { collections: true },
                    { collection: "col_explicit" },
                  ],
                },
              ],
            },
          ],
        }),
      },
    });
    mocks.categories.mockResolvedValue({
      count: 1,
      product_categories: [
        {
          id: "cat_cards",
          handle: "cards-renamed",
          name: "Cards",
          metadata: { name_ar: "بطاقات" },
          category_children: [
            { id: "child", handle: "football", name: "Football" },
          ],
        },
      ],
    });
    mocks.collections.mockResolvedValue({
      count: 3,
      collections: [
        {
          id: "col_visible",
          handle: "season",
          title: "Season",
          metadata: { title_ar: "الموسم" },
        },
        { id: "col_empty", handle: "empty", title: "Empty" },
        { id: "col_explicit", handle: "explicit", title: "Explicit" },
      ],
    });
    mocks.products.mockImplementation(async ({ collection_id: [id] }) => ({
      products: id === "col_visible" ? [{ id: "published" }] : [],
    }));
    const { dir, sections } = await getStorefrontNavigation("ar");
    expect(dir).toBe("rtl");
    expect(sections.map(({ label }) => label)).toEqual(["روابط مختارة"]);
    expect(sections[0].groups[0].items).toEqual([
      { label: "بطاقات", href: "/categories/cards-renamed" },
      { label: "Football", href: "/categories/football" },
      { label: "الموسم", href: "/collections/season" },
      { label: "Explicit", href: "/collections/explicit" },
    ]);
  });

  it("falls back to a plain Shop link if the published document contains an unsafe link", async () => {
    mocks.content.mockResolvedValue({
      content_item: {
        body: JSON.stringify({
          sections: [],
          links: [
            { href: "//example.com", label: { en: "Test", ar: "اختبار" } },
          ],
        }),
      },
    });
    const navigation = await getStorefrontNavigation("en");
    expect(navigation.sections).toEqual([]);
    expect(navigation.links).toContainEqual({ label: "Shop", href: "/shop" });
  });

  it("filters published product data for new arrivals, upcoming releases, missing lists, and offers", () => {
    const matches = (key, product) =>
      productMatchesDestination(
        { title: "Fixture", ...product },
        browseDestination(key),
        Date.parse("2026-11-01"),
        new Map([["child", ["Football Stickers"]]]),
      );
    expect(matches("new", { created_at: "2026-11-10" })).toBe(true);
    expect(matches("new", { created_at: "2026-10-31" })).toBe(false);
    expect(
      matches("new", {
        created_at: "2026-11-10",
        type: { value: "Coming Soon" },
      }),
    ).toBe(false);
    expect(matches("collections", { collection_id: "col" })).toBe(true);
    expect(matches("upcoming", { type: { value: "Pre-order" } })).toBe(true);
    expect(
      matches("missing-stickers", {
        categories: [{ id: "child" }],
        metadata: { type: "missing_list" },
      }),
    ).toBe(true);
    expect(
      matches("missing-cards", {
        title: "World Cup stickers",
        metadata: { type: "missing_list" },
      }),
    ).toBe(false);
    expect(
      matches("offers", {
        variants: [
          {
            calculated_price: { calculated_amount: 250, original_amount: 500 },
          },
        ],
      }),
    ).toBe(true);
    expect(
      matches("offers", {
        variants: [
          {
            calculated_price: { calculated_amount: 250, original_amount: 250 },
          },
        ],
      }),
    ).toBe(false);
  });
});
