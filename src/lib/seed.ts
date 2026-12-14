import { createHash } from "node:crypto";
import type { Db } from "./db";

/**
 * Reproducible synthetic dataset: six months of orders (Jun–Nov 2026) for a fictional store.
 * Same seed => byte-identical data. Category and product names are made up for this demo.
 */

export const DEFAULT_SEED = 20260601;
export const DATA_START = "2026-06-01";
export const DATA_END_EXCLUSIVE = "2026-12-01";
/** Data is "as of" this date: newer orders are still in progress and later returns haven't happened yet. */
export const AS_OF = "2026-12-05";

type CategorySpec = {
  slug: string;
  name: string;
  /** Relative chance a basket line comes from this category. */
  weight: number;
  /** Base chance that one sold unit is returned. */
  returnRate: number;
  /** Extra return chance added per month after June (lets a category drift up over time). */
  monthlyDrift?: number;
  /** Units per line: [weight for 1, weight for 2, weight for 3, ...]. */
  qtyWeights: number[];
  products: { slug: string; name: string; price: number; weight: number; returnMultiplier?: number }[];
};

export const CATALOG: CategorySpec[] = [
  {
    slug: "accessories", name: "Accessories", weight: 26, returnRate: 0.03, qtyWeights: [60, 28, 12],
    products: [
      { slug: "glide-wireless-mouse", name: "Glide Wireless Mouse", price: 89, weight: 3 },
      { slug: "volt-20k-power-bank", name: "Volt 20K Power Bank", price: 79, weight: 3 },
      { slug: "dock-3-in-1-charger", name: "Dock 3-in-1 Charger", price: 129, weight: 2, returnMultiplier: 1.6 },
      { slug: "swift-1tb-portable-ssd", name: "Swift 1TB Portable SSD", price: 109, weight: 2 },
      { slug: "braided-usb-c-cable-2m", name: "Braided USB-C Cable 2m", price: 19, weight: 5, returnMultiplier: 0.5 },
    ],
  },
  {
    slug: "audio", name: "Audio", weight: 17, returnRate: 0.065, qtyWeights: [92, 8],
    products: [
      { slug: "hush-pro-earbuds", name: "Hush Pro Earbuds", price: 229, weight: 4 },
      { slug: "hush-max-headphones", name: "Hush Max Headphones", price: 349, weight: 2 },
      { slug: "tempo-studio-headphones", name: "Tempo Studio Headphones", price: 299, weight: 2, returnMultiplier: 1.3 },
      { slug: "boom-go-speaker", name: "Boom Go Speaker", price: 149, weight: 3 },
    ],
  },
  {
    slug: "wearables", name: "Wearables", weight: 22, returnRate: 0.1, monthlyDrift: 0.012, qtyWeights: [90, 10],
    products: [
      { slug: "pulse-fit-band-2", name: "Pulse Fit Band 2", price: 129, weight: 4, returnMultiplier: 1.7 },
      { slug: "orbit-watch-s", name: "Orbit Watch S", price: 349, weight: 4 },
      { slug: "orbit-watch-ultra", name: "Orbit Watch Ultra", price: 749, weight: 1, returnMultiplier: 0.8 },
      { slug: "pulse-ring", name: "Pulse Ring", price: 299, weight: 2, returnMultiplier: 1.2 },
    ],
  },
  {
    slug: "gaming", name: "Gaming", weight: 13, returnRate: 0.06, qtyWeights: [85, 15],
    products: [
      { slug: "arc-console-slim", name: "Arc Console Slim", price: 499, weight: 2 },
      { slug: "arc-wireless-controller", name: "Arc Wireless Controller", price: 69, weight: 4 },
      { slug: "drift-handheld", name: "Drift Handheld", price: 399, weight: 2 },
      { slug: "horizon-vr-headset", name: "Horizon VR Headset", price: 499, weight: 1, returnMultiplier: 2 },
    ],
  },
  {
    slug: "smartphones", name: "Smartphones", weight: 12, returnRate: 0.045, qtyWeights: [96, 4],
    products: [
      { slug: "nova-x1-pro-256gb", name: "Nova X1 Pro 256GB", price: 1049, weight: 3 },
      { slug: "nova-x1-128gb", name: "Nova X1 128GB", price: 799, weight: 3 },
      { slug: "lumen-s9-ultra", name: "Lumen S9 Ultra", price: 1149, weight: 2 },
      { slug: "lumen-a5", name: "Lumen A5", price: 399, weight: 2 },
    ],
  },
  {
    slug: "laptops", name: "Laptops", weight: 8, returnRate: 0.055, qtyWeights: [97, 3],
    products: [
      { slug: "aero-book-14-pro", name: "Aero Book 14 Pro", price: 1899, weight: 2 },
      { slug: "aero-book-air-13", name: "Aero Book Air 13", price: 1099, weight: 3 },
      { slug: "vertex-15-oled", name: "Vertex 15 OLED", price: 1699, weight: 1 },
      { slug: "rally-g16-gaming", name: "Rally G16 Gaming", price: 1449, weight: 2 },
    ],
  },
  {
    // Deliberately tiny with a high rate: shows why the minimum-volume rule exists.
    slug: "smart-home", name: "Smart Home", weight: 0.5, returnRate: 0.3, qtyWeights: [80, 20],
    products: [
      { slug: "halo-video-doorbell", name: "Halo Video Doorbell", price: 179, weight: 1 },
      { slug: "halo-smart-plug-2-pack", name: "Halo Smart Plug 2-pack", price: 39, weight: 1 },
    ],
  },
];

export type CategoryRecord = { id: number; slug: string; name: string };
export type ProductRecord = { id: number; slug: string; name: string; category_id: number; price_cents: number };
export type OrderRecord = { id: number; order_number: string; status: string; ordered_at: string };
export type OrderItemRecord = {
  id: number; order_id: number; product_id: number; quantity: number; unit_price_cents: number; discount_cents: number;
};
export type ReturnRecord = { id: number; order_item_id: number; quantity: number; refund_cents: number; returned_at: string };

export type Dataset = {
  categories: CategoryRecord[];
  products: ProductRecord[];
  orders: OrderRecord[];
  orderItems: OrderItemRecord[];
  returns: ReturnRecord[];
};

/** mulberry32: tiny, fast, deterministic PRNG. */
function createRng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    chance: (p: number) => next() < p,
    weighted: <T>(items: T[], weightOf: (item: T) => number): T => {
      const total = items.reduce((s, i) => s + weightOf(i), 0);
      let roll = next() * total;
      for (const item of items) {
        roll -= weightOf(item);
        if (roll < 0) return item;
      }
      return items[items.length - 1];
    },
  };
}

const DAY_MS = 86_400_000;
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const pad = (n: number) => String(n).padStart(2, "0");
function stamp(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

/** Order volume multiplier by month (index 0 = June) plus promotion days. */
const MONTH_VOLUME = [0.9, 0.95, 1.08, 1.0, 1.05, 1.25];
const PROMO_DAYS: Record<string, number> = { "2026-11-27": 2.6, "2026-11-28": 1.8, "2026-11-30": 2.2 };

export function generateDataset(seed: number = DEFAULT_SEED): Dataset {
  const rng = createRng(seed);

  const categories: CategoryRecord[] = CATALOG.map((c, i) => ({ id: i + 1, slug: c.slug, name: c.name }));
  const products: ProductRecord[] = [];
  const productSpec = new Map<number, { cat: CategorySpec; returnMultiplier: number }>();
  CATALOG.forEach((cat, ci) => {
    for (const p of cat.products) {
      const id = products.length + 1;
      products.push({ id, slug: p.slug, name: p.name, category_id: ci + 1, price_cents: p.price * 100 });
      productSpec.set(id, { cat, returnMultiplier: p.returnMultiplier ?? 1 });
    }
  });

  const orders: OrderRecord[] = [];
  const orderItems: OrderItemRecord[] = [];
  const returns: ReturnRecord[] = [];
  const asOf = toDate(AS_OF);

  for (let day = toDate(DATA_START); day < toDate(DATA_END_EXCLUSIVE); day = new Date(day.getTime() + DAY_MS)) {
    const isoDay = stamp(day).slice(0, 10);
    const monthIndex = day.getUTCMonth() - 5; // June = 0
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    const expected = 12 * MONTH_VOLUME[monthIndex] * (weekend ? 1.25 : 1) * (PROMO_DAYS[isoDay] ?? 1);
    const count = Math.max(0, Math.round(expected + (rng.next() - 0.5) * 6));
    const promoWeek = isoDay >= "2026-11-24" && isoDay <= "2026-11-30";

    for (let n = 0; n < count; n++) {
      const orderedAt = new Date(day.getTime() + rng.int(7 * 3600, 23 * 3600 + 3599) * 1000);
      const ageDays = Math.floor((asOf.getTime() - orderedAt.getTime()) / DAY_MS);

      let status: string;
      if (rng.chance(0.04)) status = "CANCELLED";
      else if (ageDays <= 2) status = rng.chance(0.5) ? "PENDING" : "PROCESSING";
      else if (ageDays <= 7) status = rng.chance(0.55) ? "SHIPPED" : "DELIVERED";
      else status = "DELIVERED";

      const order: OrderRecord = {
        id: orders.length + 1,
        order_number: `TS-${isoDay.slice(2, 4)}${isoDay.slice(5, 7)}-${String(orders.length + 1).padStart(5, "0")}`,
        status,
        ordered_at: stamp(orderedAt),
      };
      orders.push(order);

      const lineCount = rng.weighted([1, 2, 3], (k) => [62, 28, 10][k - 1]);
      const usedProducts = new Set<number>();
      for (let l = 0; l < lineCount; l++) {
        const cat = rng.weighted(CATALOG, (c) => c.weight);
        const spec = rng.weighted(cat.products, (p) => p.weight);
        const product = products.find((p) => p.slug === spec.slug)!;
        if (usedProducts.has(product.id)) continue;
        usedProducts.add(product.id);

        const quantity = rng.weighted(cat.qtyWeights.map((_, i) => i + 1), (q) => cat.qtyWeights[q - 1]);
        const gross = quantity * product.price_cents;
        const discountPct = rng.chance(promoWeek ? 0.6 : 0.28)
          ? rng.weighted([5, 10, 15, 20], (p) => (promoWeek ? [1, 3, 3, 2] : [4, 4, 2, 0])[[5, 10, 15, 20].indexOf(p)])
          : 0;
        const item: OrderItemRecord = {
          id: orderItems.length + 1,
          order_id: order.id,
          product_id: product.id,
          quantity,
          unit_price_cents: product.price_cents,
          discount_cents: Math.round((gross * discountPct) / 100),
        };
        orderItems.push(item);

        if (status !== "DELIVERED") continue;

        // Each unit may be returned on its own, which naturally creates partial returns.
        const { returnMultiplier } = productSpec.get(product.id)!;
        const p = (cat.returnRate + (cat.monthlyDrift ?? 0) * monthIndex) * returnMultiplier;
        let returnedQty = 0;
        for (let u = 0; u < quantity; u++) if (rng.chance(p)) returnedQty++;
        if (returnedQty === 0) continue;

        // Split some multi-unit returns into two events. Refunds are allocated cumulatively
        // so rounding can never refund more than the line's net amount.
        const events = returnedQty >= 2 && rng.chance(0.35) ? [1, returnedQty - 1] : [returnedQty];
        const lineNet = gross - item.discount_cents;
        const delivered = orderedAt.getTime() + rng.int(3, 6) * DAY_MS;
        let cumulative = 0;
        let lastDay = delivered;
        for (const qty of events) {
          const returnedAt = lastDay + rng.int(1, 24) * DAY_MS + rng.int(0, 86_399) * 1000;
          lastDay = returnedAt;
          if (returnedAt > asOf.getTime()) break; // hasn't happened yet as of the data date
          const before = Math.round((lineNet * cumulative) / quantity);
          cumulative += qty;
          const after = Math.round((lineNet * cumulative) / quantity);
          returns.push({
            id: returns.length + 1,
            order_item_id: item.id,
            quantity: qty,
            refund_cents: after - before,
            returned_at: stamp(new Date(returnedAt)),
          });
        }
      }
    }
  }

  return { categories, products, orders, orderItems, returns };
}

/** Stable fingerprint of a dataset, used to prove the seed is reproducible. */
export function datasetChecksum(data: Dataset): string {
  return createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0, 16);
}

/** Inserts a dataset into an empty, migrated database in one transaction. */
export function insertDataset(db: Db, data: Dataset, meta: Record<string, string> = {}): void {
  const insert = {
    category: db.prepare("INSERT INTO categories (id, name, slug) VALUES (@id, @name, @slug)"),
    product: db.prepare(
      "INSERT INTO products (id, name, slug, category_id, price_cents) VALUES (@id, @name, @slug, @category_id, @price_cents)",
    ),
    order: db.prepare(
      "INSERT INTO orders (id, order_number, status, ordered_at) VALUES (@id, @order_number, @status, @ordered_at)",
    ),
    item: db.prepare(
      `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price_cents, discount_cents)
       VALUES (@id, @order_id, @product_id, @quantity, @unit_price_cents, @discount_cents)`,
    ),
    ret: db.prepare(
      `INSERT INTO returns (id, order_item_id, quantity, refund_cents, returned_at)
       VALUES (@id, @order_item_id, @quantity, @refund_cents, @returned_at)`,
    ),
    meta: db.prepare("INSERT OR REPLACE INTO dataset_meta (key, value) VALUES (?, ?)"),
  };
  db.transaction(() => {
    data.categories.forEach((r) => insert.category.run(r));
    data.products.forEach((r) => insert.product.run(r));
    data.orders.forEach((r) => insert.order.run(r));
    data.orderItems.forEach((r) => insert.item.run(r));
    data.returns.forEach((r) => insert.ret.run(r));
    for (const [k, v] of Object.entries(meta)) insert.meta.run(k, v);
  })();
}

export function seedDatabase(db: Db, seed: number = DEFAULT_SEED) {
  const data = generateDataset(seed);
  const checksum = datasetChecksum(data);
  insertDataset(db, data, { seed: String(seed), as_of: AS_OF, checksum, label: "Synthetic demo data" });
  return { checksum, counts: {
    categories: data.categories.length,
    products: data.products.length,
    orders: data.orders.length,
    orderItems: data.orderItems.length,
    returns: data.returns.length,
  } };
}
