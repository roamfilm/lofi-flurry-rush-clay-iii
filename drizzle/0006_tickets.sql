CREATE TABLE help_tickets (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, kind TEXT NOT NULL, subject TEXT NOT NULL, opened INTEGER NOT NULL, updated INTEGER NOT NULL, closed INTEGER, order_ref TEXT UNIQUE, delivered_by TEXT, hidden INTEGER DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX help_inbox ON help_tickets(kind,hidden,updated DESC);
--> statement-breakpoint
CREATE INDEX help_player ON help_tickets(owner,updated DESC);
--> statement-breakpoint
CREATE TABLE help_messages (
 id INTEGER PRIMARY KEY AUTOINCREMENT, ticket INTEGER NOT NULL, at INTEGER NOT NULL, actor TEXT NOT NULL, role TEXT NOT NULL, body TEXT NOT NULL, image TEXT UNIQUE, tx TEXT
);
--> statement-breakpoint
CREATE INDEX help_thread ON help_messages(ticket,id);
--> statement-breakpoint
CREATE TABLE help_staff (rider TEXT PRIMARY KEY, added INTEGER NOT NULL, by_owner TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE help_prices (network TEXT PRIMARY KEY, price REAL NOT NULL, updated INTEGER NOT NULL, by_owner TEXT NOT NULL);
