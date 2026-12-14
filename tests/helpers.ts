import { openDatabase, type Db } from "../src/lib/db";
import { migrate } from "../src/lib/migrate";
import type { Filters } from "../src/lib/filters";

/** A fresh, migrated in-memory database with a tiny hand-made fixture builder. */
export function createTestDb() {
  const db: Db = openDatabase(":memory:");
  migrate(db);
  let orderSeq = 0;

  const api = {
    db,
    category(id: number, slug: string, name = slug) {
      db.prepare("INSERT INTO categories (id, name, slug) VALUES (?, ?, ?)").run(id, name, slug);
      return api;
    },
    product(id: number, categoryId: number, priceCents: number, name = `Product ${id}`) {
      db.prepare("INSERT INTO products (id, name, slug, category_id, price_cents) VALUES (?, ?, ?, ?, ?)")
        .run(id, name, `p-${id}`, categoryId, priceCents);
      return api;
    },
    /** Adds an order with its lines and returns the new order item ids. */
    order(
      orderedAt: string,
      status: string,
      lines: { product: number; qty: number; price: number; discount?: number }[],
    ): number[] {
      const orderId = ++orderSeq;
      db.prepare("INSERT INTO orders (id, order_number, status, ordered_at) VALUES (?, ?, ?, ?)")
        .run(orderId, `T-${orderId}`, status, orderedAt);
      return lines.map((l) => Number(
        db.prepare(
          "INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents, discount_cents) VALUES (?, ?, ?, ?, ?)",
        ).run(orderId, l.product, l.qty, l.price, l.discount ?? 0).lastInsertRowid,
      ));
    },
    ret(orderItemId: number, qty: number, refundCents: number, returnedAt = "2026-08-15 12:00:00") {
      db.prepare("INSERT INTO returns (order_item_id, quantity, refund_cents, returned_at) VALUES (?, ?, ?, ?)")
        .run(orderItemId, qty, refundCents, returnedAt);
      return api;
    },
  };
  return api;
}

export function filters(partial: Partial<Filters> = {}): Filters {
  return { startMonth: "2026-06", endMonth: "2026-11", categories: ["a", "b", "c"], ...partial };
}
