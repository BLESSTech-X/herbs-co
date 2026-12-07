-- HBWellness manual customer and sales ledger. Money is stored as integer ngwee (cents).
CREATE TABLE IF NOT EXISTS ledger_customers (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ledger_customers_name ON ledger_customers(full_name);
CREATE INDEX IF NOT EXISTS idx_ledger_customers_phone ON ledger_customers(phone);

CREATE TABLE IF NOT EXISTS ledger_sales (
  id TEXT PRIMARY KEY,
  sale_number TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES ledger_customers(id),
  product_name TEXT NOT NULL,
  unit_price_cents INTEGER NOT NULL CHECK(unit_price_cents >= 0),
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  total_cents INTEGER NOT NULL CHECK(total_cents >= 0),
  sale_date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ledger_sales_customer ON ledger_sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_ledger_sales_date ON ledger_sales(sale_date);

CREATE TABLE IF NOT EXISTS ledger_payments (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES ledger_sales(id),
  amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  payment_method TEXT NOT NULL DEFAULT 'Cash',
  payment_date TEXT NOT NULL,
  reference TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ledger_payments_sale ON ledger_payments(sale_id);
CREATE INDEX IF NOT EXISTS idx_ledger_payments_date ON ledger_payments(payment_date);

CREATE TABLE IF NOT EXISTS ledger_adjustments (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES ledger_sales(id),
  amount_cents INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
