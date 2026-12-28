CREATE TABLE IF NOT EXISTS owner_access (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 actor TEXT NOT NULL, target TEXT NOT NULL, sponsor TEXT NOT NULL,
 event TEXT NOT NULL CHECK(event IN ('invite','accept','decline','revoke')),
 at INTEGER NOT NULL, operation TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS owner_access_target ON owner_access(target,seq DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS desk_seen (
 rider TEXT NOT NULL, ticket INTEGER NOT NULL, last_id INTEGER NOT NULL,
 PRIMARY KEY (rider,ticket)
);
