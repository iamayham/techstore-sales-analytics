-- Headline metrics for the filtered cohort.
-- Cohort = lines on DELIVERED orders placed in [:start, :end) in the selected categories.
WITH cohort AS (
  SELECT *
  FROM item_facts
  WHERE status = 'DELIVERED'
    AND ordered_at >= :start AND ordered_at < :end
    AND category_slug IN (SELECT value FROM json_each(:categories))
),
totals AS (
  SELECT
    COUNT(DISTINCT order_id)           AS completed_orders,
    COALESCE(SUM(gross_cents), 0)      AS gross_cents,
    COALESCE(SUM(discount_cents), 0)   AS discount_cents,
    COALESCE(SUM(refund_cents), 0)     AS refund_cents,
    COALESCE(SUM(units_sold), 0)       AS units_sold,
    COALESCE(SUM(returned_units), 0)   AS returned_units
  FROM cohort
)
SELECT
  completed_orders,
  gross_cents,
  discount_cents,
  refund_cents,
  gross_cents - discount_cents - refund_cents AS net_sales_cents,
  units_sold,
  returned_units,
  CASE WHEN completed_orders = 0 THEN NULL
       ELSE ROUND((gross_cents - discount_cents - refund_cents) * 1.0 / completed_orders)
  END AS avg_order_value_cents,
  CASE WHEN units_sold = 0 THEN NULL
       ELSE returned_units * 1.0 / units_sold
  END AS unit_return_rate
FROM totals;
