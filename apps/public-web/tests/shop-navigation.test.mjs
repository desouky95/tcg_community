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
import { getStorefrontNavigation } from "../src/lib/catalog/storefront-navigation.server.ts";
describe("storefront navigation data", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", mocks.content);
    mocks.categories.mockResolvedValue({ product_categories: [], count: 0 });
    mocks.collections.mockResolvedValue({ collections: [], count: 0 });
  });
  afterEach(() => vi.unstubAllGlobals());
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
        { kind: "path", path: "/shop?sort=newest", ...copy },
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
        { label: "روابط مختارة", href: "/shop?sort=newest" },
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
});
