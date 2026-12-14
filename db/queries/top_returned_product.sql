-- Within one category and date range: the product with the most returned units,
-- and its share of the category's returned units. Used for the "next step" hint.
WITH cohort AS (
  SELECT *
  FROM item_facts
  WHERE status = 'DELIVERED'
    AND ordered_at >= :start AND ordered_at < :end
    AND category_slug = :category
),
per_product AS (
  SELECT
    product_id,
    product_name,
    SUM(units_sold)     AS units_sold,
    SUM(returned_units) AS returned_units
  FROM cohort
  GROUP BY product_id
),
total AS (
  SELECT SUM(returned_units) AS returned_units FROM per_product
)
SELECT
  p.product_name,
  p.units_sold,
  p.returned_units,
  CASE WHEN p.units_sold = 0 THEN NULL ELSE p.returned_units * 1.0 / p.units_sold END AS unit_return_rate,
  CASE WHEN t.returned_units IS NULL OR t.returned_units = 0 THEN NULL
       ELSE p.returned_units * 1.0 / t.returned_units
  END AS share_of_category_returns
FROM per_product p
CROSS JOIN total t
WHERE p.returned_units > 0
ORDER BY p.returned_units DESC, p.product_name
LIMIT 1;
