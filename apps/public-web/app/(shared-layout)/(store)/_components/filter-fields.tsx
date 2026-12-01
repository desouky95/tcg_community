"use client";
import { CountPill } from "@tcg/ui-web/components/primitives/count-pill";
import { Field } from "@tcg/ui-web/components/primitives/field";
import { Input } from "@tcg/ui-web/components/primitives/input";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { SearchBox } from "@tcg/ui-web/components/patterns/search-box";
import { Accordion } from "@tcg/ui-web/components/radix/accordion";
import { Checkbox } from "@tcg/ui-web/components/radix/checkbox";
import { RadioGroup } from "@tcg/ui-web/components/radix/radio-group";
import { useId, useState } from "react";
import {
  parseCollectionFilters,
  type CollectionFilters,
} from "../../../../src/lib/catalog/collection-queries";
import type {
  AttributeFacet,
  FilterOption,
} from "../../../../src/lib/catalog/shop-data.server";

/** A missing list means the page itself already fixes that dimension, or its options failed to load. */
export type Facets = {
  categories?: FilterOption[];
  collections?: FilterOption[];
  attributes?: AttributeFacet[];
};

/** The checkbox groups, by URL parameter. */
export type ListKey = "category" | "collection" | "attr";

/**
 * How the controls report changes. `live` (desktop) follows `filters` and
 * applies each change; otherwise the controls are form defaults applied on submit (drawer).
 */
export type FieldMode =
  | { live: true; onToggle: (name: ListKey, value: string, on: boolean) => void; onAvailability: (value: string) => void }
  | { live: false };

/** Visible values per group before "Show more", and the size that earns a search box. */
const PREVIEW = 8;

export function formFilters(form: HTMLFormElement) {
  const query: Record<string, string | string[]> = {};
  const data = new FormData(form);
  for (const key of new Set(data.keys())) {
    const values = data.getAll(key).map(String);
    query[key] = values.length === 1 ? values[0] : values;
  }
  return parseCollectionFilters(query);
}

/** Enter in a group search narrows the list; it must not submit the filters form. */
export function keepSearchFromSubmitting(event: React.KeyboardEvent<HTMLFormElement>) {
  if (event.key === "Enter" && (event.target as HTMLInputElement).type === "search") {
    event.preventDefault();
  }
}

export function activeCount(filters: CollectionFilters) {
  return (
    filters.category.length +
    filters.collection.length +
    filters.attr.length +
    Number(Boolean(filters.min || filters.max)) +
    Number(Boolean(filters.availability))
  );
}

const MARKS = /\p{Diacritic}/gu;
/** Case- and accent-insensitive, so "mbappe" finds "Mbappé". */
const fold = (text: string) => text.normalize("NFD").replace(MARKS, "").toLocaleLowerCase();

const optionRow =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-1 text-wax-ink hover:bg-wax-ink/5 lg:min-h-9";

function Section({
  value,
  title,
  chosen = 0,
  children,
}: {
  value: string;
  title: string;
  chosen?: number;
  children: React.ReactNode;
}) {
  return (
    <Accordion.Item value={value} className="border-t border-wax-line">
      <Accordion.Trigger className="group px-1 font-display font-semibold text-wax-ink data-[state=open]:text-wax-ink">
        <span className="flex items-center gap-2">
          {title}
          {chosen > 0 && (
            <CountPill className="bg-primary-500 text-primary-50">
              <span className="sr-only">selected: </span>
              {chosen}
            </CountPill>
          )}
        </span>
      </Accordion.Trigger>
      {/* Mounted (display: none) while closed, so collapsed selections still submit with the drawer form. */}
      <Accordion.Content forceMount className="px-1 pb-4 text-base text-wax-ink data-[state=closed]:hidden">
        {children}
      </Accordion.Content>
    </Accordion.Item>
  );
}

type Choice = { key: string; value: string; label: string; depth?: number; count?: number };

function Choices({
  title,
  name,
  choices,
  selected,
  mode,
}: {
  title: string;
  name: ListKey;
  choices: Choice[];
  selected: string[];
  mode: FieldMode;
}) {
  const searchId = useId();
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(() =>
    choices.slice(PREVIEW).some(({ value }) => selected.includes(value)),
  );
  const query = fold(search.trim());
  const rest = choices.length - PREVIEW;
  const matches = query ? choices.filter(({ label }) => fold(label).includes(query)).length : 0;
  return (
    <>
      {rest > 0 && (
        <SearchBox
          id={searchId}
          value={search}
          onChange={setSearch}
          label={`Search ${title}`}
          placeholder={`Search ${title.toLocaleLowerCase()}`}
          className="mb-2"
        />
      )}
      <fieldset>
        <legend className="sr-only">{title}</legend>
        {/* Every value stays mounted (hidden when filtered or collapsed), so unapplied drawer ticks survive. */}
        {choices.map(({ key, value, label, depth = 0, count }, index) => {
          const on = selected.includes(value);
          const hidden = query ? !fold(label).includes(query) : index >= PREVIEW && !expanded;
          return (
            <label key={key} hidden={hidden} className={optionRow} style={{ paddingInlineStart: `${0.25 + depth * 1.25}rem` }}>
              <Checkbox
                name={name}
                value={value}
                {...(mode.live
                  ? { checked: on, onCheckedChange: (state) => mode.onToggle(name, value, state === true) }
                  : { defaultChecked: on })}
              />
              <span className="min-w-0 flex-1 wrap-anywhere">{label}</span>
              {count !== undefined && <CountPill>{count}</CountPill>}
            </label>
          );
        })}
      </fieldset>
      {query ? (
        <p aria-live="polite" className={matches ? "sr-only" : "px-1 py-2 text-sm text-wax-muted"}>
          {matches ? `${matches} ${matches === 1 ? "match" : "matches"}` : `No ${title.toLocaleLowerCase()} matches “${search.trim()}”.`}
        </p>
      ) : (
        rest > 0 && (
          <TextLink asChild className="mt-2 px-1 text-sm">
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show less" : `Show ${rest} more`}
            </button>
          </TextLink>
        )
      )}
    </>
  );
}

/** Category, collection, attribute, price and availability groups as one accordion, all open by default. */
export function FilterFields({
  filters,
  facets,
  mode,
  price,
  stockAvailable,
}: {
  filters: CollectionFilters;
  facets: Facets;
  mode: FieldMode;
  /** Undefined when region pricing is unavailable. */
  price?: React.ReactNode;
  stockAvailable: boolean;
}) {
  const options = (list: FilterOption[] = []): Choice[] =>
    list.map(({ id, handle, name, depth }) => ({ key: id, value: handle, label: name, depth }));
  const groups: { value: string; title: string; name: ListKey; choices: Choice[]; selected: string[] }[] = [
    { value: "category", title: "Category", name: "category" as const, choices: options(facets.categories), selected: filters.category },
    { value: "collection", title: "Collection", name: "collection" as const, choices: options(facets.collections), selected: filters.collection },
    ...(facets.attributes ?? []).map(({ handle, label, values }) => ({
      value: `attr:${handle}`,
      title: label,
      name: "attr" as const,
      choices: values.map(({ value, count }) => ({ key: value, value: `${handle}:${value}`, label: value, count })),
      selected: filters.attr,
    })),
  ].filter(({ choices }) => choices.length);
  // Track closed sections, so groups that appear after a navigation start open.
  const [closed, setClosed] = useState<string[]>([]);
  const all = [...groups.map(({ value }) => value), "price", "availability"];
  const availability = filters.availability || "all";
  return (
    <Accordion.Root
      type="multiple"
      value={all.filter((value) => !closed.includes(value))}
      onValueChange={(open) => setClosed(all.filter((value) => !open.includes(value)))}
    >
      {groups.map(({ value, title, name, choices, selected }) => (
        <Section key={value} value={value} title={title} chosen={choices.filter((choice) => selected.includes(choice.value)).length}>
          <Choices title={title} name={name} choices={choices} selected={selected} mode={mode} />
        </Section>
      ))}
      {price && (
        <Section value="price" title="Price" chosen={Number(Boolean(filters.min || filters.max))}>
          {price}
        </Section>
      )}
      {stockAvailable && (
        <Section value="availability" title="Availability" chosen={Number(Boolean(filters.availability))}>
          {/* "all" submits as an unknown value, which the URL parser reads as no filter. */}
          <RadioGroup.Root
            name="availability"
            aria-label="Availability"
            {...(mode.live
              ? { value: availability, onValueChange: (value: string) => mode.onAvailability(value === "all" ? "" : value) }
              : { defaultValue: availability })}
            className="grid"
          >
            {[["all", "All products"], ["in-stock", "In stock"], ["out-of-stock", "Out of stock"]].map(([value, label]) => (
              <label key={value} className={optionRow}>
                <RadioGroup.Item value={value} />
                {label}
              </label>
            ))}
          </RadioGroup.Root>
        </Section>
      )}
    </Accordion.Root>
  );
}

export function PriceRange({
  currency,
  min,
  max,
  onMin,
  onMax,
  invalid,
  submit,
}: {
  currency?: string;
  min: string;
  max: string;
  onMin: (value: string) => void;
  onMax: (value: string) => void;
  invalid: boolean;
  submit?: React.ReactNode;
}) {
  const unit = currency ? ` (${currency.toUpperCase()})` : "";
  const input = (name: string, value: string, set: (v: string) => void, placeholder: string) => (
    <Input
      name={name}
      type="number"
      inputMode="decimal"
      min="0"
      step="any"
      size="sm"
      value={value}
      onChange={(event) => set(event.target.value)}
      placeholder={placeholder}
      className="tabular-nums"
    />
  );
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 items-start gap-3">
        <Field label={`Min${unit}`} invalid={invalid}>{input("min", min, onMin, "0")}</Field>
        <Field label={`Max${unit}`} error={invalid ? "Must be at least the minimum." : undefined}>
          {input("max", max, onMax, "Any")}
        </Field>
      </div>
      {submit}
    </div>
  );
}
