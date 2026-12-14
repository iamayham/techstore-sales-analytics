-- 002_indexes_and_guards.sql
-- Indexes for the dashboard filters and joins, plus a guard so returns
-- can never exceed the units on the order line.

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_orders_status_date ON orders(status, ordered_at);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);
CREATE INDEX idx_returns_item ON returns(order_item_id);

CREATE TRIGGER returns_not_more_than_sold
BEFORE INSERT ON returns
BEGIN
  SELECT RAISE(ABORT, 'returned quantity exceeds quantity on the order line')
  WHERE NEW.quantity + COALESCE(
          (SELECT SUM(quantity) FROM returns WHERE order_item_id = NEW.order_item_id), 0)
        > (SELECT quantity FROM order_items WHERE id = NEW.order_item_id);
END;

CREATE TRIGGER returns_only_on_delivered_orders
BEFORE INSERT ON returns
BEGIN
  SELECT RAISE(ABORT, 'returns are only allowed on delivered orders')
  WHERE (SELECT o.status FROM order_items oi JOIN orders o ON o.id = oi.order_id
         WHERE oi.id = NEW.order_item_id) <> 'DELIVERED';
END;
