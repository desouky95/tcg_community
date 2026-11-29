import Medusa from "@medusajs/js-sdk";
import { createRequire } from "node:module";

const uid = "api::storefront-navigation.storefront-navigation";
const [mode = "--preview"] = process.argv.slice(2);
if (!["--preview", "--draft"].includes(mode)) {
  throw new Error(
    "Usage: node scripts/import-storefront-navigation.mjs [--preview | --draft]",
  );
}

async function allPages(load, field) {
  const items = [];
  for (;;) {
    const page = await load({ limit: 100, offset: items.length });
    items.push(...page[field]);
    if (!page[field].length || items.length >= page.count) return items;
  }
}

async function convert() {
  const baseUrl = process.env.CMS_MEDUSA_BACKEND_URL;
  const publishableKey =
    process.env.CMS_MEDUSA_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY;
  if (!baseUrl || !publishableKey)
    throw new Error(
      "Set the Medusa URL and publishable key for the source store.",
    );
  const sdk = new Medusa({ baseUrl, publishableKey });
  const { content_item } = await sdk.client.fetch(
    "/content/storefront-navigation/items/next-pull-storefront-navigation",
  );
  const source = JSON.parse(content_item.body);
  const [categoryRows, collections] = await Promise.all([
    allPages(
      (page) =>
        sdk.store.category.list({
          ...page,
          include_descendants_tree: true,
          fields: "*category_children,+metadata",
        }),
      "product_categories",
    ),
    allPages(
      (page) =>
        sdk.store.collection.list({
          ...page,
          order: "-created_at",
          fields: "id,handle,title,+metadata",
        }),
      "collections",
    ),
  ]);

  const flatten = (rows) =>
    rows.flatMap((row) =>
      row.handle && !row.metadata?.disabled
        ? [row, ...flatten(row.category_children ?? [])]
        : [],
    );
  const categories = flatten(
    categoryRows.filter((row) => !row.parent_category_id),
  );
  const categoriesByRef = new Map(
    categories.flatMap((record) => [
      [record.id, record],
      [record.handle, record],
    ]),
  );
  const collectionsByRef = new Map(
    collections.flatMap((record) => [
      [record.id, record],
      [record.handle, record],
    ]),
  );

  const needsCollectionFeed = source.sections.some(({ groups }) =>
    groups.some(({ items }) => items.some((entry) => entry.collections)),
  );
  const featured = [];
  if (needsCollectionFeed) {
    for (
      let offset = 0;
      offset < collections.length && featured.length < 12;
      offset += 12
    ) {
      const batch = collections
        .slice(offset, offset + 12)
        .filter(({ handle }) => handle);
      const results = await Promise.all(
        batch.map(({ id }) =>
          sdk.store.product.list({
            collection_id: [id],
            limit: 1,
            fields: "id",
          }),
        ),
      );
      featured.push(
        ...batch.filter((_, index) => results[index].products.length),
      );
    }
  }

  const copy = ({ en, ar }) => ({ labelEn: en, labelAr: ar });
  const catalogueLink = (kind, record, label) => ({
    kind,
    [kind === "category" ? "categoryId" : "collection"]: record.id,
    ...copy(
      label ?? {
        en: record.name ?? record.title,
        ar:
          record.metadata?.name_ar ||
          record.metadata?.title_ar ||
          record.name ||
          record.title,
      },
    ),
  });
  function destination(entry, label = entry?.label) {
    if (!entry) return;
    if (entry.href)
      return { kind: "path", path: entry.href, ...(label && copy(label)) };
    const record = entry.category
      ? categoriesByRef.get(entry.category)
      : collectionsByRef.get(entry.collection);
    if (!record?.handle) {
      console.warn(
        `Omitting unavailable Medusa reference: ${entry.category ?? entry.collection}`,
      );
      return;
    }
    return catalogueLink(
      entry.category ? "category" : "collection",
      record,
      label,
    );
  }

  return {
    links: source.links.flatMap((entry) => destination(entry) ?? []),
    sections: source.sections.map((section) => {
      const promo = destination(section.promo, section.promo?.title);
      return {
        key: section.id,
        ...copy(section.label),
        groups: section.groups.map((group) => {
          const viewAll = destination(group.all);
          return {
            ...copy(group.label),
            ...(viewAll && { viewAll }),
            links: group.items.flatMap((entry) => {
              if (entry.collections)
                return featured
                  .slice(0, 12)
                  .map((record) => catalogueLink("collection", record));
              if (entry.childrenOf) {
                return flatten(
                  categoriesByRef.get(entry.childrenOf)?.category_children ??
                    [],
                ).map((record) => catalogueLink("category", record));
              }
              return destination(entry) ?? [];
            }),
          };
        }),
        ...(promo && {
          promo,
          promoDescriptionEn: section.promo.description.en,
          promoDescriptionAr: section.promo.description.ar,
        }),
      };
    }),
  };
}

if (mode === "--preview") {
  console.log(JSON.stringify(await convert(), null, 2));
} else {
  const { compileStrapi, createStrapi } = createRequire(import.meta.url)(
    "@strapi/strapi",
  );
  const data = await convert();
  const app = await createStrapi(await compileStrapi()).load();
  try {
    const documents = app.documents(uid);
    const existing =
      (await documents.findFirst({ status: "draft" })) ??
      (await documents.findFirst({ status: "published" }));
    if (existing) {
      throw new Error(
        `A navigation document already exists (${existing.documentId}); it was preserved.`,
      );
    }
    const draft = await documents.create({ data });
    console.log(
      `Created draft ${draft.documentId}. Review and publish it in Content Manager.`,
    );
  } finally {
    await app.destroy();
  }
}
