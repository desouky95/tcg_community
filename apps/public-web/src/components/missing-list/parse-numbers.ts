/**
 * Turns pasted text such as "FWC3, MEX2-MEX6 MEX14x2, 1-20, CC-EU5" into cards of one set.
 * Every token is checked against the set's own numbers first, so any numbering style works:
 * plain numbers (1, 2), prefixed (MEX12), suffixed (MEX12x), hyphenated (CC-EU5, ESP-J10) or letter codes (RJ).
 */
export type PastedEntry<Card> = {
  key: string;
  label: string;
  quantity: number;
  card?: Card;
};

// Ranges only ever add numbers that exist in the set; the cap just bounds the loop.
const MAX_RANGE = 2000;
const SEPARATORS = /[\s,;]+/;
const QUANTITY = /^(.+?)[x×*](\d{1,2})$/i;
const MULTIPLIER = /^[x×*](\d{1,2})$/i;
const TRAILING_DIGITS = /^(.*?)(\d+)$/;

const lower = (value: string) => value.toLocaleLowerCase();

export function parsePastedNumbers<Card extends { number: string }>(text: string, cards: Card[]) {
  const index = new Map(cards.map((card, position) => [lower(card.number), position]));
  const find = (value: string) => index.get(lower(value));
  const entries = new Map<string, PastedEntry<Card>>();
  let last: PastedEntry<Card> | undefined;

  const add = (key: string, label: string, quantity: number, card?: Card) => {
    const existing = entries.get(key);
    if (existing) existing.quantity += quantity;
    else entries.set(key, { key, label, quantity, card });
    last = entries.get(key);
  };
  const addCard = (position: number, quantity: number) => {
    const card = cards[position];
    add(lower(card.number), card.number, quantity, card);
  };

  /** "MEX2-MEX6", "MEX2-6", "1-20", "CC-EU1-CC-EU5". Both ends need the same prefix; checklist order is never used,
   *  because it interleaves sections and variants (BEL19-BEL19x would sweep in another team). */
  const range = (token: string): number[] | undefined => {
    for (let at = token.indexOf("-"); at > 0; at = token.indexOf("-", at + 1)) {
      const left = token.slice(0, at);
      const right = token.slice(at + 1);
      if (find(left) === undefined || !right) continue;
      const leftParts = TRAILING_DIGITS.exec(left);
      // Shorthand: "MEX2-6" means MEX2-MEX6.
      const rightNumber = find(right) !== undefined || !leftParts || !/^\d+$/.test(right) ? right : leftParts[1] + right;
      const rightParts = TRAILING_DIGITS.exec(rightNumber);
      // Same prefix ranges may run past the set ("MEX1-MEX99"); they still only add numbers that exist.
      if (leftParts && rightParts && lower(leftParts[1]) === lower(rightParts[1])) {
        // Same prefix: count numerically, so the range does not depend on checklist order. Keep zero padding ("001").
        const [from, to] = [Number(leftParts[2]), Number(rightParts[2])].sort((a, b) => a - b);
        if (to - from >= MAX_RANGE) return undefined;
        const width = leftParts[2].startsWith("0") ? leftParts[2].length : 0;
        const positions: number[] = [];
        for (let n = from; n <= to; n++) {
          const position = find(leftParts[1] + String(n).padStart(width, "0"));
          if (position !== undefined) positions.push(position);
        }
        return positions;
      }
    }
    return undefined;
  };

  /** A single number or a range; adds the cards and reports whether anything matched. */
  const addToken = (value: string, quantity: number) => {
    const position = find(value);
    const positions = position !== undefined ? [position] : range(value);
    if (!positions?.length) return false;
    for (const at of positions) addCard(at, quantity);
    return true;
  };

  for (const token of text.split(SEPARATORS).filter(Boolean)) {
    // Whole token first: "MEX2-MEX6" must not be read as "MEX2-ME" ×6.
    if (addToken(token, 1)) continue;
    const multiplier = MULTIPLIER.exec(token);
    if (multiplier) {
      if (last) last.quantity += Number(multiplier[1]) - 1;
      continue;
    }
    const withQuantity = QUANTITY.exec(token);
    if (withQuantity && addToken(withQuantity[1], Number(withQuantity[2]))) continue;
    add(`?${lower(token)}`, token, 1);
  }
  return [...entries.values()].filter((entry) => entry.quantity > 0);
}

/** Example input built from the set itself, e.g. "MEX1, MEX2-MEX6, MEX7x2" or "1, 2-6, 7x2". */
export function exampleInput(numbers: string[]) {
  const known = new Set(numbers.map(lower));
  for (const number of numbers) {
    const parts = TRAILING_DIGITS.exec(number);
    if (!parts) continue;
    const [prefix, digits] = [parts[1], Number(parts[2])];
    const at = (offset: number) => `${prefix}${digits + offset}`;
    if ([1, 5, 6].every((offset) => known.has(lower(at(offset))))) {
      return { text: `${number}, ${at(1)}-${at(5)}, ${at(6)}x2`, range: `${at(1)}-${at(5)}`, quantity: `${at(6)}x2` };
    }
  }
  const [first = "", second] = numbers;
  const quantity = first && `${second ?? first}x2`;
  return { text: second ? `${first}, ${quantity}` : quantity, range: "", quantity };
}
