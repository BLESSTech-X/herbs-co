-- HBWellness online payment and delivery management.
ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'Airtel Money';
ALTER TABLE orders ADD COLUMN payment_reference TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid';
ALTER TABLE orders ADD COLUMN delivery_fee REAL NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN delivery_status TEXT NOT NULL DEFAULT 'not_scheduled';
ALTER TABLE orders ADD COLUMN tracking_reference TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN payment_confirmed_at TEXT;
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_status ON orders(delivery_status);
