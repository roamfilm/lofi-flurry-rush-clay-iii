CREATE TABLE rider_photos (owner TEXT NOT NULL,slot INTEGER NOT NULL,ref TEXT NOT NULL UNIQUE,PRIMARY KEY(owner,slot));
--> statement-breakpoint
CREATE TABLE photo_visitors (photo TEXT NOT NULL,rider TEXT NOT NULL,emoji INTEGER,PRIMARY KEY(photo,rider));
--> statement-breakpoint
CREATE TABLE photo_notes (id INTEGER PRIMARY KEY,photo TEXT NOT NULL,rider TEXT NOT NULL,name TEXT NOT NULL,body TEXT NOT NULL,at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX photo_order ON photo_notes(photo,id);
