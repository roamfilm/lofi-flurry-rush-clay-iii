CREATE TABLE item_grants (
 ref TEXT PRIMARY KEY, issued INTEGER NOT NULL, actor TEXT NOT NULL, rider TEXT NOT NULL,
 code TEXT NOT NULL, alias TEXT NOT NULL, sku TEXT NOT NULL, pack TEXT NOT NULL, contents TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX item_grants_recent ON item_grants(issued DESC);
--> statement-breakpoint
ALTER TABLE rider_mail ADD COLUMN removed INTEGER;
--> statement-breakpoint
CREATE INDEX desk_open_by_kind ON help_tickets(kind,id) WHERE hidden=0 AND closed IS NULL;
