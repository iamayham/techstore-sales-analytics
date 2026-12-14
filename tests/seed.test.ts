import { describe, expect, it } from "vitest";
import { createTestDb } from "./helpers";
import { AS_OF, datasetChecksum, generateDataset, insertDataset } from "../src/lib/seed";

describe("synthetic seed", () => {
  const data = generateDataset();

  it("is reproducible: the same seed gives identical data", () => {
    expect(datasetChecksum(generateDataset())).toBe(datasetChecksum(data));
    expect(datasetChecksum(generateDataset(42))).not.toBe(datasetChecksum(data));
  });

  it("covers six months with cancellations and partial returns", () => {
    const months = new Set(data.orders.map((o) => o.ordered_at.slice(0, 7)));
    expect([...months].sort()).toEqual(["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
    expect(data.orders.some((o) => o.status === "CANCELLED")).toBe(true);

    const items = new Map(data.orderItems.map((i) => [i.id, i]));
    const partial = data.returns.some((r) => r.quantity < items.get(r.order_item_id)!.quantity);
    expect(partial).toBe(true);
  });

  it("never refunds more than was paid or returns after the as-of date", () => {
    const totals = new Map<number, { qty: number; refund: number }>();
    for (const r of data.returns) {
      const t = totals.get(r.order_item_id) ?? { qty: 0, refund: 0 };
      totals.set(r.order_item_id, { qty: t.qty + r.quantity, refund: t.refund + r.refund_cents });
      expect(r.returned_at <= `${AS_OF} 23:59:59`).toBe(true);
    }
    const items = new Map(data.orderItems.map((i) => [i.id, i]));
    for (const [id, t] of totals) {
      const item = items.get(id)!;
      expect(t.qty).toBeLessThanOrEqual(item.quantity);
      expect(t.refund).toBeLessThanOrEqual(item.quantity * item.unit_price_cents - item.discount_cents);
    }
  });

  it("loads into the schema without breaking any constraint", () => {
    const t = createTestDb();
    expect(() => insertDataset(t.db, data)).not.toThrow();
    expect(t.db.prepare("SELECT COUNT(*) FROM orders").pluck().get()).toBe(data.orders.length);
  });
});
