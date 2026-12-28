CREATE TABLE rider_mail (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 rider TEXT NOT NULL,
 sent INTEGER NOT NULL,
 title TEXT NOT NULL,
 body TEXT NOT NULL,
 gift TEXT UNIQUE,
 news TEXT,
 opened INTEGER,
 claimed INTEGER,
 UNIQUE(rider,news)
);
--> statement-breakpoint
CREATE INDEX mail_recent ON rider_mail(rider,id DESC);
--> statement-breakpoint
CREATE INDEX mail_waiting ON rider_mail(rider) WHERE opened IS NULL OR (gift IS NOT NULL AND claimed IS NULL);
--> statement-breakpoint
CREATE TABLE broadcast_log (ref TEXT PRIMARY KEY,author TEXT NOT NULL,sent INTEGER NOT NULL,title TEXT NOT NULL,body TEXT NOT NULL);