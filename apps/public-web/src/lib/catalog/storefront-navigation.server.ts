import "server-only";
import type { StorefrontNavigation } from "@tcg/ui-web/next";
import { cacheLife } from "next/cache";
import type { HttpTypes } from "@medusajs/types";
import { z } from "zod";
import { sdk } from "../clients/medusa";
import { getShopNavigation } from "./shop-navigation.server";

const labels = {
  primary: ["Shop navigation", "التنقّل في المتجر"],
  mobile: ["Mobile navigation", "قائمة التنقّل"],
  open: ["Open menu", "افتح القائمة"],
  close: ["Close menu", "أغلق القائمة"],
  title: ["Navigation", "القائمة"],
  home: ["Next Pull home", "الصفحة الرئيسية لنيكست بول"],
  signIn: ["Sign in", "تسجيل الدخول"],
  account: ["Your account", "حسابك"],
  shop: ["Shop now", "تسوّق الآن"],
  viewAll: ["View all", "عرض الكل"],
  explore: ["Explore now", "تصفّح الآن"],
} as const;

type Locale = "en" | "ar";
type Link = { href: string; label: string };

const copy = z.object({
  en: z.string().trim().min(1),
  ar: z.string().trim().min(1),
});
const reference = z.string().trim().min(1);
const path = z.string().regex(/^\/(?![\/\\])[^\\\p{Cc}]*$/u);
const link = z.union([
  z.object({ href: path }),
  z.object({ category: reference }),
  z.object({ collection: reference }),
]);
const item = z.union([
  z.object({ childrenOf: reference }),
  z.object({ collections: z.literal(true) }),
  z.intersection(link, z.object({ label: copy.optional() })),
]);
const menu = z
  .object({
    links: z.array(z.object({ href: path, label: copy })).max(12),
    sections: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z0-9-]+$/),
          label: copy,
          groups: z
            .array(
              z.object({
                label: copy,
                all: link.optional(),
                items: z.array(item).max(30),
              }),
            )
            .max(6),
          promo: z
            .intersection(link, z.object({ title: copy, description: copy }))
            .optional(),
        }),
      )
      .max(12),
  })
  .refine(
    ({ sections }) =>
      new Set(sections.map(({ id }) => id)).size === sections.length,
  );

type Categories = Awaited<ReturnType<typeof getShopNavigation>>;

function flattenCategories(categories: Categories): Categories {
  return categories.flatMap((category) =>
    category.metadata?.disabled
      ? []
      : [category, ...flattenCategories(category.children)],
  );
}

function translatedName(
  metadata: Record<string, unknown> | null | undefined,
  fallback: string,
  locale: Locale,
) {
  const translated = metadata?.name_ar ?? metadata?.title_ar;
  return locale === "ar" && typeof translated === "string" && translated.trim()
    ? translated
    : fallback;
}

async function fetchCollections() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const collections: HttpTypes.StoreCollection[] = [];
  for (let offset = 0; ;) {
    const page = await sdk.store.collection.list({
      limit: 100,
      offset,
      order: "-created_at",
      fields: "id,title,handle,+metadata",
    });
    collections.push(...page.collections);
    offset += page.collections.length;
    if (!page.collections.length || offset >= page.count) return collections;
  }
}

async function fetchPublishedNavigation() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const { content_item } = await sdk.client.fetch<{
    content_item: { body: string };
  }>("/content/storefront-navigation/items/next-pull-storefront-navigation", {
    query: { fields: "body" },
  });
  return menu.parse(JSON.parse(content_item.body));
}

async function fetchFeaturedCollections() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const collections = await fetchCollections();
  const visible: HttpTypes.StoreCollection[] = [];
  for (
    let offset = 0;
    offset < collections.length && visible.length < 12;
    offset += 12
  ) {
    const batch = collections
      .slice(offset, offset + 12)
      .filter(({ handle }) => handle);
    const stock = await Promise.allSettled(
      batch.map(({ id }) =>
        sdk.store.product.list({ collection_id: [id], limit: 1, fields: "id" }),
      ),
    );
    visible.push(
      ...batch.filter((_, index) => {
        const result = stock[index];
        return (
          result.status === "fulfilled" && result.value.products.length > 0
        );
      }),
    );
  }
  return visible.slice(0, 12);
}

export async function getStorefrontNavigation(
  locale: Locale,
): Promise<StorefrontNavigation & { links: Link[] }> {
  const arabic = locale === "ar";
  const index = arabic ? 1 : 0;
  const configuration = await fetchPublishedNavigation().catch(() => null);
  const base = {
    dir: arabic ? ("rtl" as const) : ("ltr" as const),
    labels: {
      primary: labels.primary[index],
      mobile: labels.mobile[index],
      open: labels.open[index],
      close: labels.close[index],
      title: labels.title[index],
      home: labels.home[index],
      signIn: labels.signIn[index],
      account: labels.account[index],
      shop: labels.shop[index],
      viewAll: labels.viewAll[index],
      explore: labels.explore[index],
    },
  };
  if (!configuration) {
    return {
      ...base,
      sections: [],
      links: [
        { href: "/", label: arabic ? "الرئيسية" : "Home" },
        { href: "/shop", label: arabic ? "المتجر" : "Shop" },
        {
          href: "/collector-disk",
          label: arabic ? "كولكتور ديسك" : "Collector Disk",
        },
      ],
    };
  }

  const hasFeeds = configuration.sections.some(({ groups }) =>
    groups.some(({ items }) => items.some((entry) => "collections" in entry)),
  );
  const [categoryTree, collections, featuredCollections] = await Promise.all([
    getShopNavigation(),
    fetchCollections().catch(() => []),
    hasFeeds ? fetchFeaturedCollections().catch(() => []) : [],
  ]);
  const categories = flattenCategories(categoryTree);
  const categoryByRef = (ref: string) =>
    categories.find(
      ({ id, href }) =>
        id === ref || href === `/categories/${encodeURIComponent(ref)}`,
    );
  const collectionLink = ({
    handle,
    title,
    metadata,
  }: HttpTypes.StoreCollection) => ({
    href: `/collections/${encodeURIComponent(handle!)}`,
    label: translatedName(metadata, title, locale),
  });
  const categoryLink = ({ href, name, metadata }: Categories[number]) => ({
    href,
    label: translatedName(metadata, name, locale),
  });
  function resolve(
    entry: z.infer<typeof link>,
    label?: string,
  ): Link | undefined {
    if ("href" in entry) return { href: entry.href, label: label ?? "" };
    if ("category" in entry) {
      const category = categoryByRef(entry.category);
      return category && { ...categoryLink(category), ...(label && { label }) };
    }
    const collection = collections.find(
      ({ id, handle }) =>
        id === entry.collection || handle === entry.collection,
    );
    return collection?.handle
      ? { ...collectionLink(collection), ...(label && { label }) }
      : undefined;
  }

  const sections = configuration.sections.flatMap((section) => {
    const promoDestination = section.promo && resolve(section.promo);
    const promo =
      section.promo && promoDestination
        ? {
            href: promoDestination.href,
            title: section.promo.title[locale],
            description: section.promo.description[locale],
          }
        : undefined;
    const groups = section.groups.flatMap((group) => {
      const href = group.all && resolve(group.all)?.href;
      const items = group.items.flatMap((entry) => {
        if ("collections" in entry)
          return featuredCollections.map(collectionLink);
        if ("childrenOf" in entry)
          return flattenCategories(
            categoryByRef(entry.childrenOf)?.children ?? [],
          ).map(categoryLink);
        const destination = resolve(entry, entry.label?.[locale]);
        return destination?.label ? [destination] : [];
      });
      return items.length || href
        ? [{ label: group.label[locale], href, items }]
        : [];
    });
    return groups.length || promo
      ? [{ id: section.id, label: section.label[locale], groups, promo }]
      : [];
  });

  return {
    ...base,
    sections,
    links: configuration.links.map(({ href, label }) => ({
      href,
      label: label[locale],
    })),
  };
}
