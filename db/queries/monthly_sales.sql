-- Net sales and unit return rate per order month. Every month in the range
-- is listed, even when it has no orders, so the chart has no gaps.
WITH RECURSIVE months(month_start) AS (
  SELECT :start
  UNION ALL
  SELECT date(month_start, '+1 month')
  FROM months
  WHERE date(month_start, '+1 month') < :end
),
cohort AS (
  SELECT *
  FROM item_facts
  WHERE status = 'DELIVERED'
    AND ordered_at >= :start AND ordered_at < :end
    AND category_slug IN (SELECT value FROM json_each(:categories))
)
SELECT
  strftime('%Y-%m', m.month_start)                                  AS month,
  COUNT(DISTINCT c.order_id)                                        AS completed_orders,
  COALESCE(SUM(c.gross_cents - c.discount_cents - c.refund_cents), 0) AS net_sales_cents,
  COALESCE(SUM(c.units_sold), 0)                                    AS units_sold,
  COALESCE(SUM(c.returned_units), 0)                                AS returned_units,
  CASE WHEN COALESCE(SUM(c.units_sold), 0) = 0 THEN NULL
       ELSE SUM(c.returned_units) * 1.0 / SUM(c.units_sold)
  END                                                               AS unit_return_rate
FROM months m
LEFT JOIN cohort c ON c.order_month = strftime('%Y-%m', m.month_start)
GROUP BY m.month_start
ORDER BY m.month_start;
