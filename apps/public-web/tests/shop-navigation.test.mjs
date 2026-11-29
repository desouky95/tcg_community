import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  categories: vi.fn(),
  collections: vi.fn(),
  products: vi.fn(),
  content: vi.fn(),
  cacheTag: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  cacheLife: () => {},
  cacheTag: mocks.cacheTag,
}));
vi.mock("../src/lib/clients/strapi.server", () => ({
  strapiApiOrigin: "https://cms.example",
}));
vi.mock("../src/lib/clients/medusa", () => ({
  sdk: {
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
    vi.stubGlobal("fetch", mocks.content);
    mocks.categories.mockResolvedValue({ product_categories: [], count: 0 });
    mocks.collections.mockResolvedValue({ collections: [], count: 0 });
  });
  afterEach(() => vi.unstubAllGlobals());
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
  it("uses the published Strapi document and batches curated Medusa IDs", async () => {
    const copy = { labelEn: "Curated links", labelAr: "روابط مختارة" };
    const group = {
      ...copy,
      links: [
        { kind: "collection", collection: "pcol_season" },
        { kind: "category", categoryId: "pcat_cards" },
        { kind: "category", categoryId: "pcat_hidden" },
        { kind: "collection", collection: "pcol_deleted" },
        { kind: "category", categoryId: "pcat_disabled" },
        { kind: "path", path: "//example.com", ...copy },
        { kind: "path", path: "/shop?browse=new", ...copy },
      ],
      viewAll: { kind: "category", categoryId: "pcat_cards" },
    };
    const first = { ...copy, key: "first", groups: [group] };
    const second = { ...copy, key: "second", groups: [group] };
    const response = (sections) => ({
      ok: true,
      json: async () => ({ data: { links: [], sections } }),
    });
    mocks.content
      .mockResolvedValueOnce(response([first, second]))
      .mockResolvedValueOnce(response([second, first]));
    mocks.categories.mockResolvedValue({
      product_categories: [
        {
          id: "pcat_cards",
          handle: "cards-renamed",
          name: "Cards",
          metadata: { name_ar: "بطاقات" },
        },
        {
          id: "pcat_disabled",
          handle: "disabled",
          name: "Disabled",
          metadata: { disabled: true },
        },
      ],
    });
    mocks.collections.mockResolvedValue({
      collections: [
        {
          id: "pcol_season",
          handle: "season-renamed",
          title: "Season",
          metadata: { title_ar: "الموسم" },
        },
      ],
    });
    const { dir, sections } = await getStorefrontNavigation("ar");
    expect(dir).toBe("rtl");
    expect(sections.map(({ id }) => id)).toEqual(["first", "second"]);
    expect(sections[0].groups[0]).toEqual({
      label: "روابط مختارة",
      href: "/categories/cards-renamed",
      items: [
        { label: "الموسم", href: "/collections/season-renamed" },
        { label: "بطاقات", href: "/categories/cards-renamed" },
        { label: "روابط مختارة", href: "/shop?browse=new" },
      ],
    });
    const [url] = mocks.content.mock.calls[0];
    expect(url.pathname).toBe("/api/storefront-navigation");
    expect(url.searchParams.get("status")).toBe("published");
    expect(mocks.cacheTag).toHaveBeenCalledWith("strapi:storefront-content");
    expect(mocks.categories).toHaveBeenCalledTimes(1);
    expect(mocks.categories).toHaveBeenCalledWith(
      expect.objectContaining({
        id: ["pcat_cards", "pcat_disabled", "pcat_hidden"],
      }),
    );
    expect(mocks.collections).toHaveBeenCalledTimes(1);
    expect(mocks.collections).toHaveBeenCalledWith(
      expect.objectContaining({ id: ["pcol_deleted", "pcol_season"] }),
    );
    expect(mocks.products).not.toHaveBeenCalled();
    expect(
      (await getStorefrontNavigation("en")).sections.map(({ id }) => id),
    ).toEqual(["second", "first"]);
  });

  it("falls back to the basic navigation when no Strapi menu is published", async () => {
    mocks.content.mockResolvedValue({
      ok: true,
      json: async () => ({ data: null }),
    });
    const { sections, links } = await getStorefrontNavigation("en");
    expect(sections).toEqual([]);
    expect(links.map(({ href }) => href)).toEqual([
      "/",
      "/shop",
      "/collector-disk",
    ]);
    expect(mocks.categories).not.toHaveBeenCalled();
    expect(mocks.collections).not.toHaveBeenCalled();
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
