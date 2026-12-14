-- Months that have orders, for the date range filter.
SELECT DISTINCT strftime('%Y-%m', ordered_at) AS month
FROM orders
ORDER BY month;
