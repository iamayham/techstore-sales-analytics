-- One row per selected category, with the "unusually high return rate" flag.
-- Baseline = store-wide unit return rate for the same dates (all categories),
-- so the comparison does not move when the category filter changes.
-- Flag rule: units_sold >= :min_units AND rate >= baseline * :ratio.
WITH dated AS (
  SELECT *
  FROM item_facts
  WHERE status = 'DELIVERED'
    AND ordered_at >= :start AND ordered_at < :end
),
baseline AS (
  SELECT
    COALESCE(SUM(units_sold), 0)     AS units_sold,
    COALESCE(SUM(returned_units), 0) AS returned_units,
    CASE WHEN COALESCE(SUM(units_sold), 0) = 0 THEN NULL
         ELSE SUM(returned_units) * 1.0 / SUM(units_sold)
    END AS rate
  FROM dated
),
selected AS (
  SELECT id, slug, name
  FROM categories
  WHERE slug IN (SELECT value FROM json_each(:categories))
),
per_category AS (
  SELECT
    s.slug,
    s.name,
    COALESCE(SUM(d.gross_cents - d.discount_cents - d.refund_cents), 0) AS net_sales_cents,
    COALESCE(SUM(d.units_sold), 0)                                     AS units_sold,
    COALESCE(SUM(d.returned_units), 0)                                 AS returned_units,
    COUNT(DISTINCT d.order_id)                                         AS completed_orders
  FROM selected s
  LEFT JOIN dated d ON d.category_id = s.id
  GROUP BY s.id
),
rated AS (
  SELECT
    *,
    CASE WHEN units_sold = 0 THEN NULL ELSE returned_units * 1.0 / units_sold END AS unit_return_rate
  FROM per_category
)
SELECT
  r.slug,
  r.name,
  r.net_sales_cents,
  r.units_sold,
  r.returned_units,
  r.completed_orders,
  r.unit_return_rate,
  b.rate AS baseline_rate,
  CASE WHEN r.unit_return_rate IS NULL OR b.rate IS NULL OR b.rate = 0 THEN NULL
       ELSE r.unit_return_rate / b.rate
  END AS rate_vs_baseline,
  RANK() OVER (ORDER BY r.net_sales_cents DESC) AS sales_rank,
  COUNT(*) OVER ()                              AS category_count,
  CASE WHEN r.units_sold < :min_units THEN 1 ELSE 0 END AS below_min_volume,
  -- rate >= baseline * ratio, compared as cross-multiplied counts so a category sitting
  -- exactly on the threshold isn't missed because of floating point rounding.
  CASE WHEN r.units_sold >= :min_units
         AND b.returned_units > 0
         AND r.returned_units * b.units_sold >= :ratio * b.returned_units * r.units_sold
       THEN 1 ELSE 0
  END AS is_high_return,
  CASE WHEN r.units_sold > 0
         AND r.units_sold < :min_units
         AND b.returned_units > 0
         AND r.returned_units * b.units_sold >= :ratio * b.returned_units * r.units_sold
       THEN 1 ELSE 0
  END AS high_but_low_volume
FROM rated r
CROSS JOIN baseline b
ORDER BY r.net_sales_cents DESC, r.name;
