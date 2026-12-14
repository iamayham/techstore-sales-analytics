import { describe, expect, it } from "vitest";
import { createTestDb, filters } from "./helpers";
import { getCategoryBreakdown, getKpis, getMonthlySales, getTopReturnedProduct } from "../src/lib/queries";
import { buildInsight } from "../src/lib/insight";

const RULE = { ratio: 1.5, minUnits: 50 };

describe("net sales, discounts and partial returns", () => {
  it("subtracts discounts and refunds, and counts a partial return once", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 10_000);
    // 3 units at $100 with a $30 discount; 1 unit comes back for $90.
    const [item] = t.order("2026-07-10 10:00:00", "DELIVERED", [{ product: 1, qty: 3, price: 10_000, discount: 3_000 }]);
    t.ret(item, 1, 9_000);

    const k = getKpis(t.db, filters({ categories: ["a"] }));
    expect(k.gross_cents).toBe(30_000);
    expect(k.discount_cents).toBe(3_000);
    expect(k.refund_cents).toBe(9_000);
    expect(k.net_sales_cents).toBe(18_000);
    expect(k.units_sold).toBe(3);
    expect(k.returned_units).toBe(1);
    expect(k.unit_return_rate).toBeCloseTo(1 / 3);
    expect(k.completed_orders).toBe(1);
    expect(k.avg_order_value_cents).toBe(18_000);
  });

  it("does not double count sales when one line has several return events", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 5_000);
    const [item] = t.order("2026-07-10 10:00:00", "DELIVERED", [{ product: 1, qty: 4, price: 5_000 }]);
    t.ret(item, 1, 5_000, "2026-07-20 09:00:00").ret(item, 2, 10_000, "2026-07-25 09:00:00");

    const k = getKpis(t.db, filters({ categories: ["a"] }));
    expect(k.gross_cents).toBe(20_000); // would be 40_000 with a join fan-out
    expect(k.units_sold).toBe(4);
    expect(k.returned_units).toBe(3);
    expect(k.net_sales_cents).toBe(5_000);
    expect(k.unit_return_rate).toBeCloseTo(0.75);
  });

  it("rejects a return larger than the units on the line", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 5_000);
    const [item] = t.order("2026-07-10 10:00:00", "DELIVERED", [{ product: 1, qty: 2, price: 5_000 }]);
    t.ret(item, 1, 5_000);
    expect(() => t.ret(item, 2, 10_000)).toThrow(/exceeds quantity/);
  });
});

describe("cancelled and in-progress orders", () => {
  it("excludes cancelled orders and orders that are not delivered yet", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 10_000);
    t.order("2026-07-01 10:00:00", "DELIVERED", [{ product: 1, qty: 1, price: 10_000 }]);
    t.order("2026-07-02 10:00:00", "CANCELLED", [{ product: 1, qty: 5, price: 10_000 }]);
    t.order("2026-07-03 10:00:00", "SHIPPED", [{ product: 1, qty: 2, price: 10_000 }]);
    t.order("2026-07-04 10:00:00", "PENDING", [{ product: 1, qty: 2, price: 10_000 }]);

    const k = getKpis(t.db, filters({ categories: ["a"] }));
    expect(k.completed_orders).toBe(1);
    expect(k.units_sold).toBe(1);
    expect(k.net_sales_cents).toBe(10_000);
    const [row] = getCategoryBreakdown(t.db, filters({ categories: ["a"] }), RULE);
    expect(row.units_sold).toBe(1);
  });

  it("refuses returns on a cancelled order", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 10_000);
    const [item] = t.order("2026-07-02 10:00:00", "CANCELLED", [{ product: 1, qty: 1, price: 10_000 }]);
    expect(() => t.ret(item, 1, 10_000)).toThrow(/delivered/);
  });
});

describe("empty filters and zero denominators", () => {
  it("returns zeros and nulls (not NaN or errors) when no category is selected", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 10_000);
    t.order("2026-07-01 10:00:00", "DELIVERED", [{ product: 1, qty: 1, price: 10_000 }]);
    const f = filters({ categories: [] });

    const k = getKpis(t.db, f);
    expect(k).toMatchObject({ completed_orders: 0, net_sales_cents: 0, units_sold: 0, returned_units: 0 });
    expect(k.avg_order_value_cents).toBeNull();
    expect(k.unit_return_rate).toBeNull();

    const monthly = getMonthlySales(t.db, f);
    expect(monthly.map((m) => m.month)).toEqual(["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
    expect(monthly.every((m) => m.net_sales_cents === 0 && m.unit_return_rate === null)).toBe(true);

    const rows = getCategoryBreakdown(t.db, f, RULE);
    expect(rows).toEqual([]);
    expect(buildInsight(rows, null, RULE)).toEqual({ kind: "empty" });
  });

  it("gives a null rate for a selected category with no sales, and never flags it", () => {
    const t = createTestDb().category(1, "a").category(2, "b").product(1, 1, 10_000);
    t.order("2026-07-01 10:00:00", "DELIVERED", [{ product: 1, qty: 1, price: 10_000 }]);
    const rows = getCategoryBreakdown(t.db, filters({ categories: ["a", "b"] }), RULE);
    const b = rows.find((r) => r.slug === "b")!;
    expect(b).toMatchObject({ units_sold: 0, returned_units: 0, net_sales_cents: 0, is_high_return: 0 });
    expect(b.unit_return_rate).toBeNull();
    expect(b.rate_vs_baseline).toBeNull();
  });

  it("handles a date range with no orders at all (null baseline)", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 10_000);
    const rows = getCategoryBreakdown(t.db, filters({ startMonth: "2026-06", endMonth: "2026-06", categories: ["a"] }), RULE);
    expect(rows[0].baseline_rate).toBeNull();
    expect(rows[0].is_high_return).toBe(0);
    expect(getTopReturnedProduct(t.db, filters(), "a")).toBeNull();
  });

  it("handles a store with sales but zero returns (baseline of 0%)", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 1_000);
    t.order("2026-07-01 10:00:00", "DELIVERED", [{ product: 1, qty: 60, price: 1_000 }]);
    const [row] = getCategoryBreakdown(t.db, filters({ categories: ["a"] }), RULE);
    expect(row.unit_return_rate).toBe(0);
    expect(row.rate_vs_baseline).toBeNull();
    expect(row.is_high_return).toBe(0);
  });
});

describe("date range", () => {
  it("includes the last second of the end month and excludes the next month", () => {
    const t = createTestDb().category(1, "a").product(1, 1, 1_000);
    t.order("2026-07-31 23:59:59", "DELIVERED", [{ product: 1, qty: 1, price: 1_000 }]);
    t.order("2026-08-01 00:00:00", "DELIVERED", [{ product: 1, qty: 1, price: 1_000 }]);
    const k = getKpis(t.db, filters({ startMonth: "2026-07", endMonth: "2026-07", categories: ["a"] }));
    expect(k.completed_orders).toBe(1);
  });
});

describe("unusually high return rate rule", () => {
  /** Category a: 100 units, 5 returned. Category b: `bUnits` units with `bReturned` returned. */
  function store(bUnits: number, bReturned: number) {
    const t = createTestDb().category(1, "a").category(2, "b").product(1, 1, 1_000).product(2, 2, 1_000);
    const [a] = t.order("2026-07-01 10:00:00", "DELIVERED", [{ product: 1, qty: 100, price: 1_000 }]);
    t.ret(a, 5, 5_000);
    const [b] = t.order("2026-07-02 10:00:00", "DELIVERED", [{ product: 2, qty: bUnits, price: 1_000 }]);
    if (bReturned) t.ret(b, bReturned, bReturned * 1_000);
    return t;
  }

  it("flags a category at exactly 1.5× the store-wide rate (boundary is inclusive)", () => {
    // Store: 200 units, 20 returned = 10%. Category b: 15/100 = 15% = exactly 1.5×.
    const t = store(100, 15);
    const b = getCategoryBreakdown(t.db, filters({ categories: ["a", "b"] }), RULE).find((r) => r.slug === "b")!;
    expect(b.unit_return_rate).toBeCloseTo(0.15);
    expect(b.baseline_rate).toBeCloseTo(0.1);
    expect(b.is_high_return).toBe(1);
  });

  it("does not flag a category just under the multiple", () => {
    // Store: 200 units, 19 returned = 9.5%. b: 14% = 1.47×.
    const t = store(100, 14);
    const b = getCategoryBreakdown(t.db, filters({ categories: ["a", "b"] }), RULE).find((r) => r.slug === "b")!;
    expect(b.is_high_return).toBe(0);
  });

  it("does not flag a tiny category, however high its rate", () => {
    // b sells 10 units and 5 come back (50%), but 10 < 50 minimum units.
    const t = store(10, 5);
    const b = getCategoryBreakdown(t.db, filters({ categories: ["a", "b"] }), RULE).find((r) => r.slug === "b")!;
    expect(b.unit_return_rate).toBeCloseTo(0.5);
    expect(b.is_high_return).toBe(0);
    expect(b.below_min_volume).toBe(1);
    expect(b.high_but_low_volume).toBe(1);
  });

  it("keeps the baseline store-wide when the category filter changes", () => {
    const t = store(100, 15);
    const only = getCategoryBreakdown(t.db, filters({ categories: ["b"] }), RULE);
    expect(only).toHaveLength(1);
    expect(only[0].baseline_rate).toBeCloseTo(0.1);
    expect(only[0].is_high_return).toBe(1);
  });

  it("builds a finding and next step from the flagged category", () => {
    const t = store(100, 15);
    const f = filters({ categories: ["a", "b"] });
    const rows = getCategoryBreakdown(t.db, f, RULE);
    const top = getTopReturnedProduct(t.db, f, "b");
    const insight = buildInsight(rows, top, RULE);
    expect(insight.kind).toBe("high-return");
    if (insight.kind !== "high-return") return;
    expect(insight.finding).toContain("15.0%");
    expect(insight.finding).toContain("1.5×");
    expect(insight.finding).toContain("10.0%");
    expect(insight.nextStep).toContain("Product 2");
    expect(insight.finding + insight.nextStep).not.toMatch(/because|caused|due to/i);
  });
});

describe("average order value with a category filter", () => {
  it("uses only the selected category's sales over the orders that contain it", () => {
    const t = createTestDb().category(1, "a").category(2, "b").product(1, 1, 1_000).product(2, 2, 9_000);
    t.order("2026-07-01 10:00:00", "DELIVERED", [{ product: 1, qty: 1, price: 1_000 }, { product: 2, qty: 1, price: 9_000 }]);
    t.order("2026-07-02 10:00:00", "DELIVERED", [{ product: 1, qty: 3, price: 1_000 }]);
    const k = getKpis(t.db, filters({ categories: ["a"] }));
    expect(k.completed_orders).toBe(2);
    expect(k.net_sales_cents).toBe(4_000);
    expect(k.avg_order_value_cents).toBe(2_000);
  });
});
