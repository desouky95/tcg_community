import { useId, useState } from "react";
import { Button, SearchBox, Select, ToggleGroup } from "@tcg/ui-web";
import { useTranslation } from "react-i18next";
import type { CatalogueFilterValues, useDashboard } from "./dashboard.hook";

type Dashboard = ReturnType<typeof useDashboard>;
type Category = NonNullable<Dashboard["categories"]>["data"][number];
type Props = {
  draft: CatalogueFilterValues;
  onChange: (next: Partial<CatalogueFilterValues>) => void;
  categories: Category[];
  /** Sidebar mode: fill the given height and let only the category list scroll. */
  fill?: boolean;
};

const SORTS = ["newest", "name", "year_desc", "year_asc", "cards"] as const;
const THIS_YEAR = new Date().getFullYear();
// shortcut: fixed 1990..this year range; derive from the catalogue once a years endpoint exists.
const YEARS = Array.from({ length: THIS_YEAR - 1989 }, (_, i) => String(THIS_YEAR - i));

// Parent categories shown before "Show all"; the active one is always kept in view.
const CATEGORY_PREVIEW = 8;
const heading = "mb-3 font-display text-sm font-semibold text-wax-ink";
const categoryRow = (active: boolean) =>
  `focus-ring flex min-h-11 w-full items-center rounded-md px-3 text-start text-sm transition-colors ${
    active ? "bg-wax-ink font-semibold text-background" : "text-wax-muted hover:bg-wax-input hover:text-wax-ink"
  }`;

const ANY = "any"; // Radix Select items cannot use "" as a value.

/** Shared Select with a visible label; opens downward and scrolls long option lists. */
function LabeledSelect({ id, label, value, onChange, options }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; disabled?: boolean }[];
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <label id={`${id}-label`} htmlFor={id} className="text-xs font-semibold text-wax-muted">
        {label}
      </label>
      <Select.Root value={value} onValueChange={onChange}>
        <Select.Trigger id={id} aria-labelledby={`${id}-label ${id}`} className="min-h-11 min-w-0 text-sm">
          <Select.Value />
        </Select.Trigger>
        <Select.Content side="bottom" className="max-h-[min(18rem,var(--radix-select-content-available-height))] min-w-0">
          {options.map((option) => (
            <Select.Item key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    </div>
  );
}

/** Sort, type, year and category controls over a draft; the caller decides when to apply it. */
export function CatalogueFilters({ draft, onChange, categories, fill = false }: Props) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [categoryQuery, setCategoryQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const activeParent = categories.find(
    (cat) => cat.slug === draft.category || cat.children.some((sub) => sub.slug === draft.category),
  );

  // A search shows every match; a matching subcategory brings its parent along, expanded.
  const needle = categoryQuery.trim().toLocaleLowerCase(i18n.language);
  const matches = (name: string) => name.toLocaleLowerCase(i18n.language).includes(needle);
  const results = needle
    ? categories.flatMap((cat) => {
        const subs = cat.children.filter((sub) => matches(sub.name));
        return matches(cat.name) || subs.length ? [{ cat, subs: matches(cat.name) ? [] : subs }] : [];
      })
    : categories.map((cat) => ({ cat, subs: [] as Category[] }));
  const collapsed = !needle && !showAll && results.length > CATEGORY_PREVIEW;
  const visible = collapsed
    ? results.filter((row, index) => index < CATEGORY_PREVIEW || row.cat.slug === activeParent?.slug)
    : results;

  return (
    <div className={fill ? "flex min-h-0 flex-1 flex-col gap-5" : "grid gap-6"}>
      <LabeledSelect
        id={`${id}-sort`}
        label={t("dashboard.sort")}
        value={draft.sort}
        onChange={(sort) => onChange({ sort })}
        options={SORTS.map((sort) => ({ value: sort, label: t(`dashboard.sort_${sort}`) }))}
      />

      <fieldset className="min-w-0 shrink-0">
        <legend className={heading}>{t("dashboard.type")}</legend>
        <ToggleGroup.Root
          type="single"
          value={draft.type ?? "all"}
          onValueChange={(value) => value && onChange({ type: value === "all" ? null : value })}
          className="grid grid-cols-3 gap-1 rounded-md border border-wax-line bg-wax-input/70 p-1"
        >
          {(["all", "card", "sticker"] as const).map((type) => (
            <ToggleGroup.Item key={type} value={type} className="min-h-11 px-1 text-xs">
              {t(`dashboard.type_${type}`)}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </fieldset>

      <fieldset className="min-w-0 shrink-0">
        <legend className={heading}>{t("dashboard.year")}</legend>
        <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
          {([
            ["year_from", "yearFrom", draft.yearFrom],
            ["year_to", "yearTo", draft.yearTo],
          ] as const).map(([key, field, value]) => (
            <LabeledSelect
              key={key}
              id={`${id}-${key}`}
              label={t(`dashboard.${key}`)}
              value={value ?? ANY}
              onChange={(next) => onChange({ [field]: next === ANY ? null : next })}
              options={[
                { value: ANY, label: t("dashboard.year_any") },
                // Keep the range valid: "from" never passes "to" and vice versa.
                ...YEARS.map((year) => ({
                  value: year,
                  label: year,
                  disabled: field === "yearFrom" ? Boolean(draft.yearTo && year > draft.yearTo) : Boolean(draft.yearFrom && year < draft.yearFrom),
                })),
              ]}
            />
          ))}
        </div>
      </fieldset>
      {/* A div, not a fieldset: fieldsets do not shrink reliably as flex items, and this list must. */}
      <div role="group" aria-labelledby={`${id}-category`} className={fill ? "flex min-h-0 min-w-0 flex-1 flex-col" : "min-w-0"}>
        <h3 id={`${id}-category`} className={heading}>{t("dashboard.category")}</h3>
        <SearchBox
          id={`${id}-category-search`}
          value={categoryQuery}
          onChange={setCategoryQuery}
          label={t("dashboard.category_search")}
          placeholder={t("dashboard.category_search")}
          className="mb-2 flex-none"
        />
        <ul
          role="list"
          className={`grid min-w-0 grid-cols-1 content-start gap-0.5 ${fill ? "-mx-1 min-h-24 flex-1 overflow-y-auto overscroll-contain px-1 [scrollbar-width:thin]" : ""}`}
        >
          {!needle && (
            <li>
              <button type="button" aria-pressed={!draft.category} onClick={() => onChange({ category: null })} className={categoryRow(!draft.category)}>
                {t("dashboard.all")}
              </button>
            </li>
          )}
          {visible.map(({ cat, subs }) => {
            const open = activeParent?.slug === cat.slug;
            const children = subs.length ? subs : open ? cat.children : [];
            return (
              <li key={cat.id}>
                <button type="button" aria-pressed={draft.category === cat.slug} onClick={() => onChange({ category: cat.slug })} className={`${categoryRow(draft.category === cat.slug)} ${open ? "font-semibold text-wax-ink" : ""}`}>
                  <bdi className="block min-w-0 truncate">{cat.name}</bdi>
                </button>
                {children.length > 0 && (
                  <ul role="list" aria-label={t("dashboard.subcategory")} className="ms-3 mt-0.5 grid min-w-0 grid-cols-1 gap-0.5 border-s border-wax-line ps-2">
                    {children.map((sub) => (
                      <li key={sub.id}>
                        <button type="button" aria-pressed={draft.category === sub.slug} onClick={() => onChange({ category: sub.slug })} className={categoryRow(draft.category === sub.slug)}>
                          <bdi className="block min-w-0 truncate">{sub.name}</bdi>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        {needle && results.length === 0 && (
          <p role="status" className="px-3 py-2 text-sm text-wax-muted">{t("dashboard.category_no_match")}</p>
        )}
        {!needle && results.length > CATEGORY_PREVIEW && (
          <Button variant="ghost" tone="primary" size="sm" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="mt-1 max-w-full shrink-0 self-start whitespace-normal text-start">
            {showAll ? t("dashboard.category_show_less") : t("dashboard.category_show_all", { count: results.length })}
          </Button>
        )}
      </div>

    </div>
  );
}
