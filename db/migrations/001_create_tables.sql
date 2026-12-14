-- 001_create_tables.sql
-- Core tables, adapted from TechStore's Prisma schema (Category, Product, Order, OrderItem)
-- and extended with line-level discounts and partial returns, which TechStore does not model.
-- Money is stored as integer cents to avoid floating point rounding.

CREATE TABLE categories (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL UNIQUE,
  slug  TEXT NOT NULL UNIQUE
);

CREATE TABLE products (
  id           INTEGER PRIMARY KEY,
  name         TEXT NOT NULL,
  slug         TEXT NOT NULL UNIQUE,
  category_id  INTEGER NOT NULL REFERENCES categories(id),
  price_cents  INTEGER NOT NULL CHECK (price_cents > 0)
);

CREATE TABLE orders (
  id            INTEGER PRIMARY KEY,
  order_number  TEXT NOT NULL UNIQUE,
  status        TEXT NOT NULL
                CHECK (status IN ('PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
  ordered_at    TEXT NOT NULL  -- UTC, 'YYYY-MM-DD HH:MM:SS'
);

CREATE TABLE order_items (
  id                INTEGER PRIMARY KEY,
  order_id          INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id        INTEGER NOT NULL REFERENCES products(id),
  quantity          INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents  INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  discount_cents    INTEGER NOT NULL DEFAULT 0
                    CHECK (discount_cents >= 0 AND discount_cents <= quantity * unit_price_cents)
);

-- One row per return event. A line can be returned in part (quantity < line quantity)
-- or across several events.
CREATE TABLE returns (
  id             INTEGER PRIMARY KEY,
  order_item_id  INTEGER NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  quantity       INTEGER NOT NULL CHECK (quantity > 0),
  refund_cents   INTEGER NOT NULL CHECK (refund_cents >= 0),
  returned_at    TEXT NOT NULL
);
