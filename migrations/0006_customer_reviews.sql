-- Public customer reviews with owner moderation.
CREATE TABLE IF NOT EXISTS customer_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  display_name_consent INTEGER NOT NULL DEFAULT 0,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  feedback TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','rejected')),
  owner_response TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  moderated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_status_created ON customer_reviews(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_reviews_ip_created ON customer_reviews(ip_hash,created_at);
