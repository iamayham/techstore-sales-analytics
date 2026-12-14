-- 003_item_facts_view.sql
-- One row per order line with its returns already rolled up.
-- Returns are summed per line *before* joining, so a line with several
-- return events is never double counted (no join fan-out).

CREATE VIEW item_facts AS
SELECT
  oi.id                                   AS item_id,
  o.id                                    AS order_id,
  o.status                                AS status,
  o.ordered_at                            AS ordered_at,
  strftime('%Y-%m', o.ordered_at)         AS order_month,
  c.id                                    AS category_id,
  c.slug                                  AS category_slug,
  c.name                                  AS category_name,
  p.id                                    AS product_id,
  p.name                                  AS product_name,
  oi.quantity                             AS units_sold,
  oi.quantity * oi.unit_price_cents       AS gross_cents,
  oi.discount_cents                       AS discount_cents,
  COALESCE(r.returned_units, 0)           AS returned_units,
  COALESCE(r.refund_cents, 0)             AS refund_cents
FROM order_items oi
JOIN orders o     ON o.id = oi.order_id
JOIN products p   ON p.id = oi.product_id
JOIN categories c ON c.id = p.category_id
LEFT JOIN (
  SELECT order_item_id,
         SUM(quantity)     AS returned_units,
         SUM(refund_cents) AS refund_cents
  FROM returns
  GROUP BY order_item_id
) r ON r.order_item_id = oi.id;

-- Small key/value table describing the generated dataset (seed, as-of date).
CREATE TABLE dataset_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
