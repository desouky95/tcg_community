import Link from "next/link";
import { Arrow, SectionFrame, pick, tones, themeOf, type SectionContext, type SectionOf } from "./shared";
import { getStorefrontNavigation } from "../../lib/catalog/storefront-navigation.server";
import { listDiscovery } from "../../lib/catalog/shop-data.server";

type Section = SectionOf<"section.link-index">;
type Props = { section: Section; ctx: SectionContext };
type Row = { key: string; label: string; href?: string; chips: { href: string; label: string }[] };

const name = (metadata: Record<string, unknown> | null | undefined, fallback: string, ar: boolean) => {
  const value = ar ? metadata?.name_ar : undefined;
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
};

async function navigationRows(ctx: SectionContext): Promise<Row[]> {
  const navigation = await getStorefrontNavigation(ctx.locale);
  return navigation.sections.map((s) => ({ key: s.id, label: s.label, href: s.href ?? s.groups.find((g) => g.href)?.href, chips: s.groups.flatMap((g) => g.items).slice(0, 8) }));
}

async function categoryRows(section: Section, ctx: SectionContext): Promise<Row[]> {
  const source = section.source;
  const parent = source?.fromPage ? (ctx.page.kind === "category" ? ctx.page.id : undefined) : source?.parentCategoryId?.trim() || null;
  if (parent === undefined) return [];
  const { categories } = await listDiscovery();
  const live = categories.filter((c) => c.handle && !c.metadata?.disabled);
  const href = (handle: string) => `/categories/${encodeURIComponent(handle)}`;
  const ar = ctx.locale === "ar";
  return live
    .filter((c) => (c.parent_category_id ?? null) === parent)
    .slice(0, source?.limit ?? 8)
    .map((c) => ({
      key: c.id,
      label: name(c.metadata, c.name, ar),
      href: href(c.handle!),
      chips: live.filter((child) => child.parent_category_id === c.id).slice(0, 8).map((child) => ({ href: href(child.handle!), label: name(child.metadata, child.name, ar) })),
    }));
}

function manualRows(section: Section, ctx: SectionContext): Row[] {
  return (section.groups ?? []).map((group) => ({
    key: String(group.id),
    label: pick(ctx.locale, group.labelEn, group.labelAr),
    href: ctx.link(group.viewAll)?.href,
    chips: (group.links ?? []).flatMap((l) => { const link = ctx.link(l); return link?.label ? [link] : []; }).slice(0, 8),
  }));
}

function rows(section: Section, ctx: SectionContext): Promise<Row[]> | Row[] {
  if (section.navigation) return navigationRows(ctx);
  return section.source?.kind === "categories" ? categoryRows(section, ctx) : manualRows(section, ctx);
}

/** #8 big-type index: each row a department in display type, its sub-departments as chips. */
export async function LinkIndex({ section, ctx }: Props) {
  const list = (await Promise.resolve(rows(section, ctx)).catch(() => [])).filter((row) => row.label && (row.href || row.chips.length));
  if (!list.length) return null;
  const theme = themeOf(section.header);
  const c = tones[theme];
  const hover = theme === "dark" ? "group-hover/row:text-signature-lime-500" : "group-hover/row:text-secondary-500";
  return (
    <SectionFrame header={section.header} ctx={ctx}>
      <ul role="list">
        {list.map((row) => (
          <li key={row.key} className={`group/row grid items-center gap-6 border-b py-[22px] first:border-t min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] ${c.line}`}>
            {row.href ? (
              <Link href={row.href} className={`group focus-ring inline-flex min-h-11 items-center gap-4 font-display text-[clamp(1.75rem,3.6vw,3rem)] leading-none font-bold tracking-[-0.03em] transition-colors ${c.text} ${hover}`}>
                {row.label}
                <Arrow className={`size-8 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-visible:opacity-100 ${theme === "dark" ? "text-signature-lime-500" : "text-secondary-500"}`} />
              </Link>
            ) : (
              <span className={`font-display text-[clamp(1.75rem,3.6vw,3rem)] leading-none font-bold tracking-[-0.03em] ${c.text}`}>{row.label}</span>
            )}
            {row.chips.length > 0 && (
              <ul role="list" className="flex flex-wrap gap-2">
                {row.chips.filter((chip, index, all) => all.findIndex((c) => c.href === chip.href) === index).map((chip) => (
                  <li key={chip.href}>
                    <Link href={chip.href} className={`focus-ring inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium transition-colors ${c.chip}`}>{chip.label}</Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}
