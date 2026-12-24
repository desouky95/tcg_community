import "server-only";
import { blogPath } from "../cms/blog-path";
import type { StorefrontNavigation } from "@tcg/ui-web/next";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { sdk } from "../clients/medusa";
import { strapiApiOrigin } from "../clients/strapi.server";
import { getStrapiURL } from "../cms/homepage.server";
import { medusaTag } from "#lib/catalog/medusa-cache-tags";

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
  tabs: ["Quick navigation", "تنقّل سريع"],
  search: ["Search products", "ابحث عن المنتجات"],
} as const;

type Locale = "en" | "ar";
type Link = { href: string; label: string; image?: string };


const text = z.string().trim().min(1);
const copy = { labelEn: text, labelAr: text };
const editorialReference = z.object({
  slug: z.string().nullish(),
  titleEn: z.string().nullish(),
  titleAr: z.string().nullish(),
});
const editorialRelation = z.union([
  editorialReference,
  z.object({ data: editorialReference.nullable() }),
]).nullish();
const link = z.object({
  kind: z.enum(["path", "category", "collection", "page", "blog"]),
  path: z.string().nullish(),
  categoryId: z.string().nullish(),
  collection: z.string().nullish(),
  // A malformed value drops the filters, not the whole menu.
  filters: z.array(z.string()).nullish().catch(null),
  page: editorialRelation,
  blog: editorialRelation,
  labelEn: z.string().nullish(),
  labelAr: z.string().nullish(),
  image: z.object({ url: z.string() }).nullish(),
});
const group = z.object({
  ...copy,
  links: z.array(link),
  viewAll: link.nullish(),
});
const section = z.object({
  ...copy,
  key: z.string().regex(/^[a-z0-9-]+$/),
  destination: link.nullish(),
  groups: z.array(group),
  promo: link.nullish(),
  promoDescriptionEn: z.string().nullish(),
  promoDescriptionAr: z.string().nullish(),
});
const menu = z.object({ links: z.array(link), sections: z.array(section) });
type Destination = z.infer<typeof link>;

const storefrontPath = /^\/(?![\/\\])[^\\\p{Cc}]*$/u;

/** Appends CMS-picked attribute filters as the listing's `attr` parameters. */
function withFilters(href: string, filters: string[] | null | undefined) {
  const values = (filters ?? []).filter((item) => item.indexOf(":") > 0);
  if (!values.length) return href;
  const url = new URL(href, "http://storefront.invalid");
  for (const value of values) url.searchParams.append("attr", value);
  return `${url.pathname}${url.search}${url.hash}`;
}

async function requestNavigation(populate: Record<string, string>) {
  const url = new URL("/api/storefront-navigation", strapiApiOrigin);
  url.search = new URLSearchParams({ status: "published", ...populate }).toString();
  const token = process.env.PUBLIC_WEB_STRAPI_API_TOKEN;
  const response = await fetch(url, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok)
    throw new Error(`Strapi navigation request failed (${response.status})`);
  return (await response.json()).data;
}

async function fetchPublishedNavigation() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag("strapi:storefront-content");

  return menu.parse(await requestNavigation({
    "populate[links][populate][image]": "true",
    "populate[links][populate][page]": "true",
    "populate[links][populate][blog]": "true",
    "populate[sections][populate][destination][populate][image]": "true",
    "populate[sections][populate][destination][populate][page]": "true",
    "populate[sections][populate][destination][populate][blog]": "true",
    "populate[sections][populate][promo][populate][image]": "true",
    "populate[sections][populate][promo][populate][page]": "true",
    "populate[sections][populate][promo][populate][blog]": "true",
    "populate[sections][populate][groups][populate][viewAll][populate][image]": "true",
    "populate[sections][populate][groups][populate][viewAll][populate][page]": "true",
    "populate[sections][populate][groups][populate][viewAll][populate][blog]": "true",
    "populate[sections][populate][groups][populate][links][populate][image]": "true",
    "populate[sections][populate][groups][populate][links][populate][page]": "true",
    "populate[sections][populate][groups][populate][links][populate][blog]": "true",
  }));
}

async function fetchCategories(id: string[]) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag(medusaTag.categories);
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
  cacheTag(medusaTag.categories);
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
      tabs: labels.tabs[index],
      search: labels.search[index],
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
    ...configuration.sections.flatMap(({ groups, promo, destination }) => [
      destination,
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
      if (href && storefrontPath.test(href)) return { href: withFilters(href, entry.filters), label, image: entry.image?.url ? getStrapiURL(entry.image.url) : undefined };
      return;
    }
    if (entry.kind === "page" || entry.kind === "blog") {
      const value = entry[entry.kind];
      const record = value && "data" in value ? value.data : value;
      if (!record) return;
      const slug = record?.slug?.trim();
      if (!slug) return;
      const title = arabic ? record.titleAr?.trim() : record.titleEn?.trim();
      return {
        href: entry.kind === "blog" ? blogPath(slug, locale) : `/pages/${encodeURIComponent(slug)}`,
        label: label || title || record.titleEn?.trim() || "",
        image: entry.image?.url ? getStrapiURL(entry.image.url) : undefined,
      };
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
      href: withFilters(
        `/${entry.kind === "category" ? "categories" : "collections"}/${encodeURIComponent(record.handle)}`,
        entry.filters,
      ),
      label:
        label ||
        (arabic && typeof translated === "string" && translated.trim()) ||
        category?.name ||
        collection?.title ||
        "",
      image: entry.image?.url ? getStrapiURL(entry.image.url) : undefined,
    };
  }

  const resolveLinks = (entries: Destination[]) =>
    entries.flatMap((entry) => {
      const resolved = resolve(entry);
      return resolved?.label ? [resolved] : [];
    });
  const keys = new Set<string>();
  const sections = configuration.sections.flatMap((section): StorefrontNavigation["sections"] => {
    if (keys.has(section.key)) return [];
    keys.add(section.key);
    const href = resolve(section.destination)?.href;
    if (href) return [{ id: section.key, label: labelOf(section), href, groups: [] }];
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
  return { ...base, sections, links: resolveLinks(configuration.links) };
}
