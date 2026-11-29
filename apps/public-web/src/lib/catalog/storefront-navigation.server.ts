import "server-only";
import type { StorefrontNavigation } from "@tcg/ui-web/next";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { sdk } from "../clients/medusa";
import { strapiApiOrigin } from "../clients/strapi.server";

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

const text = z.string().trim().min(1);
const copy = { labelEn: text, labelAr: text };
const link = z.object({
  kind: z.enum(["path", "category", "collection"]),
  path: z.string().nullish(),
  categoryId: z.string().nullish(),
  collection: z.string().nullish(),
  labelEn: z.string().nullish(),
  labelAr: z.string().nullish(),
});
const group = z.object({
  ...copy,
  links: z.array(link),
  viewAll: link.nullish(),
});
const section = z.object({
  ...copy,
  key: z.string().regex(/^[a-z0-9-]+$/),
  groups: z.array(group),
  promo: link.nullish(),
  promoDescriptionEn: z.string().nullish(),
  promoDescriptionAr: z.string().nullish(),
});
const menu = z.object({ links: z.array(link), sections: z.array(section) });
type Destination = z.infer<typeof link>;

const storefrontPath = /^\/(?![\/\\])[^\\\p{Cc}]*$/u;

async function fetchPublishedNavigation() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag("strapi:storefront-content");

  const url = new URL("/api/storefront-navigation", strapiApiOrigin);
  url.search = new URLSearchParams({
    status: "published",
    "populate[links]": "true",
    "populate[sections][populate][groups][populate][links]": "true",
    "populate[sections][populate][groups][populate][viewAll]": "true",
    "populate[sections][populate][promo]": "true",
  }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  const response = await fetch(url, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok)
    throw new Error(`Strapi navigation request failed (${response.status})`);
  return menu.parse((await response.json()).data);
}

async function fetchCategories(id: string[]) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const { product_categories } = await sdk.store.category.list({
    id,
    limit: id.length,
    fields: "id,handle,name,+metadata",
  });
  return product_categories.filter((entry) => !entry.metadata?.disabled);
}

async function fetchCollections(id: string[]) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const { collections } = await sdk.store.collection.list({
    id,
    limit: id.length,
    fields: "id,handle,title,+metadata",
  });
  return collections;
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

  const destinations = [
    ...configuration.links,
    ...configuration.sections.flatMap(({ groups, promo }) => [
      promo,
      ...groups.flatMap(({ links, viewAll }) => [...links, viewAll]),
    ]),
  ];
  const ids = (kind: "category" | "collection") =>
    [
      ...new Set(
        destinations.flatMap((entry) => {
          if (entry?.kind !== kind) return [];
          const id = (
            kind === "category" ? entry.categoryId : entry.collection
          )?.trim();
          return id ? [id] : [];
        }),
      ),
    ].sort();
  const categoryIds = ids("category");
  const collectionIds = ids("collection");
  const [categories, collections] = await Promise.all([
    categoryIds.length ? fetchCategories(categoryIds).catch(() => []) : [],
    collectionIds.length ? fetchCollections(collectionIds).catch(() => []) : [],
  ]);
  const categoryById = new Map(categories.map((entry) => [entry.id, entry]));
  const collectionById = new Map(collections.map((entry) => [entry.id, entry]));
  const labelOf = ({
    labelEn,
    labelAr,
  }: Pick<Destination, "labelEn" | "labelAr">) =>
    (arabic ? labelAr?.trim() : labelEn?.trim()) || labelEn?.trim() || "";

  function resolve(entry: Destination | null | undefined): Link | undefined {
    if (!entry) return;
    const label = labelOf(entry);
    if (entry.kind === "path") {
      const href = entry.path?.trim();
      if (href && storefrontPath.test(href)) return { href, label };
      return;
    }
    const category =
      entry.kind === "category"
        ? categoryById.get(entry.categoryId?.trim() ?? "")
        : undefined;
    const collection =
      entry.kind === "collection"
        ? collectionById.get(entry.collection?.trim() ?? "")
        : undefined;
    const record = category ?? collection;
    if (!record?.handle) return;
    const translated = record.metadata?.name_ar ?? record.metadata?.title_ar;
    return {
      href: `/${entry.kind === "category" ? "categories" : "collections"}/${encodeURIComponent(record.handle)}`,
      label:
        label ||
        (arabic && typeof translated === "string" && translated.trim()) ||
        category?.name ||
        collection?.title ||
        "",
    };
  }

  const resolveLinks = (entries: Destination[]) =>
    entries.flatMap((entry) => {
      const resolved = resolve(entry);
      return resolved?.label ? [resolved] : [];
    });
  const keys = new Set<string>();
  const sections = configuration.sections.flatMap((section) => {
    if (keys.has(section.key)) return [];
    keys.add(section.key);
    const groups = section.groups.flatMap((group) => {
      const href = resolve(group.viewAll)?.href;
      const items = resolveLinks(group.links);
      return items.length || href
        ? [{ label: labelOf(group), href, items }]
        : [];
    });
    const promotion = resolve(section.promo);
    const description = (
      arabic ? section.promoDescriptionAr : section.promoDescriptionEn
    )?.trim();
    const promo =
      promotion?.label && description
        ? { href: promotion.href, title: promotion.label, description }
        : undefined;
    return groups.length || promo
      ? [{ id: section.key, label: labelOf(section), groups, promo }]
      : [];
  });
  console.log({ links: resolveLinks(configuration.links) });
  return { ...base, sections, links: resolveLinks(configuration.links) };
}
