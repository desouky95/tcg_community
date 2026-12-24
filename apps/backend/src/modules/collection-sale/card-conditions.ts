/** The one condition scale, best to worst: card sale items store the key, singles use the label as their `condition` attribute. */
export const cardConditions = {
  mint: "Mint",
  near_mint: "Near mint",
  excellent: "Excellent",
  very_good: "Very good",
  good: "Good",
  poor: "Poor",
} as const;

export type CardCondition = keyof typeof cardConditions;

export const cardConditionKeys = Object.keys(cardConditions) as CardCondition[];
