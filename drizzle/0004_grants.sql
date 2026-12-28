-- Owner gifts never alter paid order status. The receipt and balance change commit together.
CREATE TABLE IF NOT EXISTS flurry_grants (
 ref TEXT PRIMARY KEY NOT NULL,
 issued INTEGER NOT NULL,
 actor TEXT NOT NULL,
 rider TEXT NOT NULL,
 code TEXT NOT NULL,
 alias TEXT NOT NULL,
 pack TEXT NOT NULL,
 currency TEXT NOT NULL CHECK(currency IN ('cash','diamonds')),
 amount INTEGER NOT NULL CHECK(amount > 0),
 starting INTEGER NOT NULL CHECK(starting >= 0 AND starting <= 9007199254740991 - amount)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS flurry_grants_time ON flurry_grants(issued DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS flurry_grants_rider ON flurry_grants(rider,issued DESC);
