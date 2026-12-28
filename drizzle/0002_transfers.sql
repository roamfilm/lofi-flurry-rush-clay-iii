-- Keep invoices out of the gameplay snapshot and all user-facing profile queries.
CREATE TABLE flurry_orders (
 ref TEXT PRIMARY KEY, owner TEXT NOT NULL, token TEXT NOT NULL, units TEXT NOT NULL,
 amount TEXT NOT NULL, pack INTEGER NOT NULL, currency TEXT NOT NULL, credit INTEGER NOT NULL,
 rate REAL NOT NULL, opened INTEGER NOT NULL, expires INTEGER NOT NULL, excluded TEXT NOT NULL,
 reported TEXT, detected TEXT, paid INTEGER, UNIQUE(token,units), UNIQUE(token,detected)
);
--> statement-breakpoint
CREATE INDEX flurry_buyer ON flurry_orders(owner,opened);
--> statement-breakpoint
CREATE TABLE flurry_network (token TEXT PRIMARY KEY, stamp INTEGER NOT NULL, price REAL NOT NULL, quote_at INTEGER NOT NULL, baseline TEXT NOT NULL);
