CREATE TABLE flurry (
 id TEXT PRIMARY KEY, value TEXT, rev INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0,
 nickname TEXT UNIQUE, touched INTEGER NOT NULL, previous TEXT
);
--> statement-breakpoint
CREATE INDEX flurry_recent ON flurry(touched);

