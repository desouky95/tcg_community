import type { Card } from "@tcg/api-contracts";

export type GroupBy = "auto" | "section" | "type";
export type CardGroup = { key: string; label: string; cards: Card[]; sub?: CardGroup[] };
type Field = "section" | "type";
type Labels = { noSection: string; mainSet: string };

// A type averaging this many cards per unbroken run is a set of its own (inserts, Coca-Cola, Update);
// below it, it only marks scattered cards (one foil per team) and shows as a tile badge.
const SET_MIN_AVG_RUN = 4;
// A set this large gets section sub-headings when its sections form blocks of a useful size.
const SUBGROUP_MIN_CARDS = 40;
const SUBGROUP_MIN_BLOCKINESS = 0.6;
const SUBGROUP_MIN_AVG_SIZE = 5;
// A set holding most of the checklist is the main album: its sections become the top-level groups.
const MAIN_SET_SHARE = 0.5;

/** Imported checklists mark a missing section or type as "-" or leave it empty. */
const fieldValue = (card: Card, field: Field) => {
  const value = card[field]?.trim();
  return value && value !== "-" ? value : undefined;
};

const inPrintOrder = (cards: Card[]) => [...cards].sort((a, b) => a.order - b.order || a.id - b.id);

/** Runs of equal values in print order, keyed by value (missing = ""). */
const runStats = (ordered: Card[], field: Field) => {
  const stats = new Map<string, { cards: number; runs: number }>();
  ordered.forEach((card, index) => {
    const key = fieldValue(card, field) ?? "";
    const stat = stats.get(key) ?? { cards: 0, runs: 0 };
    stat.cards += 1;
    if (index === 0 || (fieldValue(ordered[index - 1], field) ?? "") !== key) stat.runs += 1;
    stats.set(key, stat);
  });
  return stats;
};

/** Types that only mark scattered cards; they get a tile badge instead of a group. */
export const markerTypes = (cards: Card[]) => {
  const markers = new Set<string>();
  for (const [key, { cards: count, runs }] of runStats(inPrintOrder(cards), "type")) {
    if (key && count / runs < SET_MIN_AVG_RUN) markers.add(key);
  }
  return markers;
};

/** Groups in order of their first card; `keyOf` decides membership, cards without a value share one group. */
const groupOrdered = (ordered: Card[], keyOf: (card: Card) => string, label: (key: string) => string) => {
  const groups = new Map<string, CardGroup>();
  for (const card of ordered) {
    const key = keyOf(card);
    const group = groups.get(key);
    if (group) group.cards.push(card);
    else groups.set(key, { key, label: label(key), cards: [card] });
  }
  return [...groups.values()];
};

const bySection = (ordered: Card[], labels: Labels, prefix = "") =>
  groupOrdered(
    ordered,
    (card) => fieldValue(card, "section") ?? "",
    (key) => key || labels.noSection,
  ).map((group) => ({ ...group, key: `${prefix}${group.key}` }));

/** Section sub-headings for a large set whose sections form real blocks (a 280-card base set by team). */
const withSections = (group: CardGroup, labels: Labels): CardGroup => {
  if (group.cards.length < SUBGROUP_MIN_CARDS) return group;
  const stats = runStats(group.cards, "section");
  const runs = [...stats.values()].reduce((sum, stat) => sum + stat.runs, 0);
  if (stats.size < 2 || stats.size / runs < SUBGROUP_MIN_BLOCKINESS) return group;
  if (group.cards.length / stats.size < SUBGROUP_MIN_AVG_SIZE) return group;
  return { ...group, sub: bySection(group.cards, labels, `${group.key}/`) };
};

/** Each card joins the set of the type block it sits in; marker cards join the set around them. */
const setKeys = (ordered: Card[], markers: Set<string>) => {
  const keys = new Map<number, string>();
  let current: string | undefined;
  const pending: Card[] = [];
  for (const card of ordered) {
    const type = fieldValue(card, "type") ?? "";
    if (markers.has(type)) {
      if (current === undefined) pending.push(card);
      else keys.set(card.id, current);
      continue;
    }
    current = type;
    keys.set(card.id, type);
    // Markers before the first set block belong to that first set.
    for (const early of pending.splice(0)) keys.set(early.id, type);
  }
  for (const card of pending) keys.set(card.id, "");
  return keys;
};

/** Print-order grouping: type sets, the main album opened into its sections, large sets split by section. */
const autoGroups = (ordered: Card[], labels: Labels) => {
  const keys = setKeys(ordered, markerTypes(ordered));
  const sets = groupOrdered(ordered, (card) => keys.get(card.id) ?? "", (key) => key || labels.mainSet);
  return sets.flatMap((set) => {
    const group = withSections(set, labels);
    const isMain = group.cards.length > ordered.length * MAIN_SET_SHARE;
    return isMain ? (group.sub ?? bySection(group.cards, labels)) : [group];
  });
};

export const groupCards = (cards: Card[], mode: GroupBy, labels: Labels): CardGroup[] => {
  const ordered = inPrintOrder(cards);
  if (mode === "section") return bySection(ordered, labels);
  if (mode === "type") {
    return groupOrdered(ordered, (card) => fieldValue(card, "type") ?? "", (key) => key || labels.mainSet);
  }
  return autoGroups(ordered, labels);
};
