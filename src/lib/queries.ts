import type { Db } from "./db";
import { loadSql } from "./sql";
import type { HighReturnRule } from "./config";
import { toRangeParams, type FilterOptions, type Filters } from "./filters";

export type Kpis = {
  completed_orders: number;
  gross_cents: number;
  discount_cents: number;
  refund_cents: number;
  net_sales_cents: number;
  units_sold: number;
  returned_units: number;
  avg_order_value_cents: number | null;
  unit_return_rate: number | null;
};

export type MonthlyRow = {
  month: string;
  completed_orders: number;
  net_sales_cents: number;
  units_sold: number;
  returned_units: number;
  unit_return_rate: number | null;
};

export type CategoryRow = {
  slug: string;
  name: string;
  net_sales_cents: number;
  units_sold: number;
  returned_units: number;
  completed_orders: number;
  unit_return_rate: number | null;
  baseline_rate: number | null;
  rate_vs_baseline: number | null;
  sales_rank: number;
  category_count: number;
  below_min_volume: 0 | 1;
  is_high_return: 0 | 1;
  high_but_low_volume: 0 | 1;
};

export type TopReturnedProduct = {
  product_name: string;
  units_sold: number;
  returned_units: number;
  unit_return_rate: number | null;
  share_of_category_returns: number | null;
};

export function getFilterOptions(db: Db): FilterOptions {
  const months = db.prepare(loadSql("filter_options")).pluck().all() as string[];
  const categories = db.prepare(loadSql("categories")).all() as FilterOptions["categories"];
  return { months, categories };
}

export function getDatasetMeta(db: Db): Record<string, string> {
  const rows = db.prepare("SELECT key, value FROM dataset_meta").all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function getKpis(db: Db, filters: Filters): Kpis {
  return db.prepare(loadSql("kpis")).get(toRangeParams(filters)) as Kpis;
}

export function getMonthlySales(db: Db, filters: Filters): MonthlyRow[] {
  return db.prepare(loadSql("monthly_sales")).all(toRangeParams(filters)) as MonthlyRow[];
}

export function getCategoryBreakdown(db: Db, filters: Filters, rule: HighReturnRule): CategoryRow[] {
  return db
    .prepare(loadSql("category_breakdown"))
    .all({ ...toRangeParams(filters), min_units: rule.minUnits, ratio: rule.ratio }) as CategoryRow[];
}

export function getTopReturnedProduct(db: Db, filters: Filters, categorySlug: string): TopReturnedProduct | null {
  const { start, end } = toRangeParams(filters);
  const row = db.prepare(loadSql("top_returned_product")).get({ start, end, category: categorySlug });
  return (row as TopReturnedProduct | undefined) ?? null;
}
