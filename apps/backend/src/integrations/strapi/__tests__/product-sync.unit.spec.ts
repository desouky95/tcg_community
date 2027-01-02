import { syncProduct } from "../product-sync";

const payload = { id: "prod_1", title: "Test", handle: "test" };
function response(data: unknown) {
  return { ok: true, status: 200, json: async () => data };
}
function container(product: unknown = payload) {
  return {
    resolve(key: string) {
      if (key === "locking")
        return { execute: async (_: string, fn: () => Promise<void>) => fn() };
      if (key === "query")
        return { graph: async () => ({ data: product ? [product] : [] }) };
      throw new Error(`Unexpected service ${key}`);
    },
  } as any;
}
beforeEach(() => {
  process.env.BACKEND_STRAPI_SYNC_URL = "http://cms.test";
  process.env.BACKEND_STRAPI_SYNC_TOKEN = "secret";
});
afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.BACKEND_STRAPI_SYNC_URL;
  delete process.env.BACKEND_STRAPI_SYNC_TOKEN;
});

test("creates the product with only its ID, handle and title", async () => {
  const requests: { url: string; init?: RequestInit }[] = [];
  global.fetch = jest.fn(async (url, init) => {
    requests.push({ url: String(url), init });
    if (init?.method === "POST")
      return response({
        data: { documentId: "product-doc", medusaId: "prod_1" },
      }) as any;
    return response({
      data: [],
      meta: { pagination: { pageCount: 1 } },
    }) as any;
  }) as jest.Mock;
  await syncProduct("prod_1", container());
  const writes = requests.filter((r) => r.init?.method);
  expect(writes.map((r) => r.url)).toEqual(["http://cms.test/api/products"]);
  expect(JSON.parse(String(writes[0].init?.body)).data).toEqual({
    medusaId: "prod_1",
    handle: "test",
    title: "Test",
  });
});
test("refuses a handle belonging to another product before writes", async () => {
  global.fetch = jest.fn(async (url) => {
    const u = new URL(String(url));
    const data = u.searchParams.has("filters[handle][$eq]")
      ? [{ documentId: "other", medusaId: "prod_2" }]
      : [];
    return response({ data, meta: { pagination: { pageCount: 1 } } }) as any;
  }) as jest.Mock;
  await expect(syncProduct("prod_1", container())).rejects.toThrow(
    "identity conflict",
  );
  expect(
    (global.fetch as jest.Mock).mock.calls.every(([, init]) => !init?.method),
  ).toBe(true);
});
test("preserves deleted Medusa products and raises transient CMS errors for retry", async () => {
  global.fetch = jest.fn(async () => ({ ok: false, status: 503 })) as jest.Mock;
  await syncProduct("prod_1", container(null));
  expect(global.fetch).not.toHaveBeenCalled();
  await expect(syncProduct("prod_1", container())).rejects.toThrow("HTTP 503");
});
