// Prints the numbers quoted in the README's "Findings" section, straight from the SQL queries.
import { openDatabase } from "../src/lib/db";
import { getDashboardData } from "../src/lib/dashboard";
import { fmt } from "../src/lib/format";
import { parseFilters } from "../src/lib/filters";
import { getFilterOptions } from "../src/lib/queries";

const db = openDatabase();
const filters = parseFilters({}, getFilterOptions(db));
const d = getDashboardData(db, filters);

console.log(`Range: ${filters.startMonth} to ${filters.endMonth}, all categories\n`);
console.log("KPIs:", {
  netSales: fmt.money(d.kpis.net_sales_cents),
  completedOrders: d.kpis.completed_orders,
  avgOrderValue: fmt.moneyExact(d.kpis.avg_order_value_cents),
  unitReturnRate: fmt.percent(d.kpis.unit_return_rate),
});
console.table(
  d.categories.map((c) => ({
    category: c.name,
    salesRank: c.sales_rank,
    netSales: fmt.money(c.net_sales_cents),
    unitsSold: c.units_sold,
    returned: c.returned_units,
    rate: fmt.percent(c.unit_return_rate),
    vsStore: fmt.ratio(c.rate_vs_baseline),
    flag: c.is_high_return ? "HIGH" : c.high_but_low_volume ? "high, low volume" : "",
  })),
);
console.table(
  d.monthly.map((m) => ({
    month: m.month,
    netSales: fmt.money(m.net_sales_cents),
    orders: m.completed_orders,
    rate: fmt.percent(m.unit_return_rate),
  })),
);
console.log("\nInsight:", d.insight);
db.close();
