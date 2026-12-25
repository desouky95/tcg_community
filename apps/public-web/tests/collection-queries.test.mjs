import { describe, expect, it } from "vitest";
import { attributeFilter, filterCollectionProducts, filterQuery, missingLast, parseCollectionFilters, stockStatus } from "../src/lib/catalog/collection-queries";

const product = (id, price, quantity) => ({ id, title: id, created_at: "2026-01-01", variants: [{ manage_inventory: true, allow_backorder: false, inventory_quantity: quantity, calculated_price: { calculated_amount: price, currency_code: "egp" } }] });

describe("collection filters", () => {
  it("normalizes invalid URL values", () => {
    expect(parseCollectionFilters({ sort: "wrong", min: "-3", page: "0", availability: "bad" })).toEqual({ sort: "-season", min: "", max: "", page: 1, availability: "", category: [], collection: [], attr: [] });
  });
  it("keeps several category and collection selections in the URL", () => {
    const filters = parseCollectionFilters({ category: ["cards", "stickers", "cards"], collection: "world-cup" });
    expect(filters.category).toEqual(["cards", "stickers"]);
    expect(filterQuery(filters)).toBe("?category=cards&category=stickers&collection=world-cup");
  });
  it("filters and sorts the complete result by calculated price and stock", () => {
    const items = [product("a", 30, 1), product("b", 10, 0), product("c", 20, 1)];
    const filters = parseCollectionFilters({ min: "15", availability: "in-stock", sort: "price" });
    expect(filterCollectionProducts(items, filters).map(item => item.id)).toEqual(["c", "a"]);
    expect(stockStatus(items[1])).toBe("out-of-stock");
  });
  it("does not claim unknown inventory is sold out", () => {
    expect(stockStatus({ variants: [{ manage_inventory: true }] })).toBeUndefined();
  });
  it("lists available products before sold-out, Pre-order and Coming Soon ones in every sort", () => {
    const items = [product("sold", 40, 0), { ...product("soon", 30, 5), type: { value: "Coming Soon" } }, { ...product("pre", 20, 5), type: { value: "Pre-order" } }, product("a", 10, 1), product("b", 15, 1)];
    const order = (query) => filterCollectionProducts(items, parseCollectionFilters(query)).map(item => item.id);
    expect(order({ sort: "-price" })).toEqual(["b", "a", "sold", "soon", "pre"]);
    expect(order({ q: "card" })).toEqual(["a", "b", "sold", "soon", "pre"]);
  });
  it("adds price-list products to the Sale deal only", () => {
    const tagged = (...values) => ({ attributes: { $overlaps: values } });
    expect(attributeFilter(["deal:Sale", "deal:Bundle", "team:Liverpool"], undefined, ["prod_1"])).toEqual([
      { $or: [tagged("deal:Sale", "deal:Bundle"), { id: { $in: ["prod_1"] } }] },
      tagged("team:Liverpool"),
    ]);
    expect(attributeFilter(["deal:Bundle"], undefined, ["prod_1"])).toEqual([tagged("deal:Bundle")]);
    expect(attributeFilter(["deal:Sale"])).toEqual([tagged("deal:Sale")]);
  });
  it("keeps products without a price last in both price orders", () => {
    expect(missingLast(undefined, 30, true)).toBeGreaterThan(0);
    expect(missingLast(undefined, 30, false)).toBeGreaterThan(0);
    expect(missingLast(30, undefined, false)).toBeLessThan(0);
  });
});
