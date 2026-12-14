import { HIGH_RETURN_RULE } from "./config";
import type { Db } from "./db";
import type { Filters } from "./filters";
import { buildInsight, pickFocusCategory } from "./insight";
import { getCategoryBreakdown, getKpis, getMonthlySales, getTopReturnedProduct } from "./queries";

/** Runs every query the page needs for one set of filters. */
export function getDashboardData(db: Db, filters: Filters) {
  const kpis = getKpis(db, filters);
  const monthly = getMonthlySales(db, filters);
  const categories = getCategoryBreakdown(db, filters, HIGH_RETURN_RULE);
  const focus = pickFocusCategory(categories);
  const topProduct = focus ? getTopReturnedProduct(db, filters, focus.slug) : null;
  const insight = buildInsight(categories, topProduct, HIGH_RETURN_RULE);
  const baselineRate = categories[0]?.baseline_rate ?? null;
  return { kpis, monthly, categories, insight, baselineRate, rule: HIGH_RETURN_RULE };
}

export type DashboardData = ReturnType<typeof getDashboardData>;
