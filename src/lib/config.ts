/**
 * Rules for flagging an "unusually high" unit return rate.
 * Both values are passed into the SQL as parameters and shown on the page.
 */
export const HIGH_RETURN_RULE = {
  /** A category is flagged when its rate is at least this multiple of the store-wide rate. */
  ratio: 1.5,
  /** ...and it sold at least this many units in the selected range, so tiny categories can't dominate. */
  minUnits: 50,
} as const;

export type HighReturnRule = { ratio: number; minUnits: number };
