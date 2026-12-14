import type { HighReturnRule } from "./config";
import { fmt } from "./format";
import type { CategoryRow, TopReturnedProduct } from "./queries";

export type Insight =
  | { kind: "high-return"; finding: string; nextStep: string; note?: string; categorySlug: string }
  | { kind: "none-flagged"; finding: string; nextStep: string; note?: string }
  | { kind: "empty" };

/** Picks the flagged category that sells best (rows arrive sorted by net sales from SQL). */
export function pickFocusCategory(rows: CategoryRow[]): CategoryRow | null {
  return rows.find((r) => r.is_high_return === 1) ?? null;
}

/**
 * Builds the "What stands out" text from numbers that were all computed in SQL.
 * It reports what the data shows and suggests where to look next; it does not guess at causes.
 */
export function buildInsight(
  rows: CategoryRow[],
  topProduct: TopReturnedProduct | null,
  rule: HighReturnRule,
): Insight {
  const withSales = rows.filter((r) => r.units_sold > 0);
  if (withSales.length === 0) return { kind: "empty" };

  const lowVolume = rows.filter((r) => r.high_but_low_volume === 1);
  const note = lowVolume.length
    ? `${lowVolume.map((r) => `${r.name} (${fmt.percent(r.unit_return_rate)} on ${fmt.int(r.units_sold)} units)`).join(", ")} ${lowVolume.length === 1 ? "is" : "are"} above the bar but under the ${rule.minUnits}-unit minimum, so ${lowVolume.length === 1 ? "it isn't" : "they aren't"} flagged.`
    : undefined;

  const focus = pickFocusCategory(rows);
  if (focus) {
    const others = rows.filter((r) => r.is_high_return === 1 && r.slug !== focus.slug);
    const sales =
      focus.category_count > 1
        ? `${focus.name} ranks #${focus.sales_rank} of ${focus.category_count} categories by net sales (${fmt.money(focus.net_sales_cents)})`
        : `${focus.name} brought in ${fmt.money(focus.net_sales_cents)} in net sales`;
    const finding =
      `${sales}, yet ${fmt.percent(focus.unit_return_rate)} of its units were returned. ` +
      `That is ${fmt.ratio(focus.rate_vs_baseline)} the store-wide rate of ${fmt.percent(focus.baseline_rate)}.` +
      (others.length ? ` Also flagged: ${others.map((r) => r.name).join(", ")}.` : "");
    const nextStep = topProduct && topProduct.share_of_category_returns !== null
      ? `Start with ${topProduct.product_name}, which accounts for ${fmt.percent(topProduct.share_of_category_returns, 0)} of ${focus.name} returned units (${fmt.percent(topProduct.unit_return_rate)} of its units). Review its return records before the next reorder.`
      : `Review the return records for ${focus.name} before the next reorder.`;
    return { kind: "high-return", finding, nextStep, note, categorySlug: focus.slug };
  }

  const eligible = withSales.filter((r) => r.below_min_volume === 0 && r.unit_return_rate !== null);
  const highest = [...eligible].sort((a, b) => (b.unit_return_rate ?? 0) - (a.unit_return_rate ?? 0))[0];
  const finding = highest
    ? `No category is unusually high here. The highest is ${highest.name} at ${fmt.percent(highest.unit_return_rate)}, ${fmt.ratio(highest.rate_vs_baseline)} the store-wide rate of ${fmt.percent(highest.baseline_rate)}; the flag starts at ${rule.ratio}×.`
    : `No category in this view sold the ${rule.minUnits} units needed to judge its return rate.`;
  const nextStep = highest
    ? `Keep an eye on ${highest.name} in the monthly view; nothing needs action from this view yet.`
    : `Widen the date range or add categories to get enough volume to compare.`;
  return { kind: "none-flagged", finding, nextStep, note };
}
