-- Orders issued before the USD checkout keep their token amounts and history.
ALTER TABLE flurry_orders ADD COLUMN usd_cents INTEGER CHECK (usd_cents IS NULL OR usd_cents > 0);
