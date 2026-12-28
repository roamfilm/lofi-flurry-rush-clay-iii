-- One owner campaign, one reservation per authenticated rider, one Inbox gift.
CREATE TABLE redeem_codes (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 display TEXT NOT NULL,
 normalized TEXT NOT NULL UNIQUE,
 created INTEGER NOT NULL,
 author TEXT NOT NULL,
 updated INTEGER NOT NULL,
 editor TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 reward TEXT NOT NULL,
 sku TEXT NOT NULL,
 contents TEXT NOT NULL,
 expires INTEGER,
 stopped INTEGER NOT NULL DEFAULT 0 CHECK(stopped IN (0,1)),
 capacity INTEGER CHECK(capacity IS NULL OR capacity>0),
 used INTEGER NOT NULL DEFAULT 0 CHECK(used>=0 AND (capacity IS NULL OR used<=capacity))
);
--> statement-breakpoint
CREATE TABLE redeem_claims (
 code_id INTEGER NOT NULL REFERENCES redeem_codes(id),
 rider TEXT NOT NULL,
 gift TEXT NOT NULL UNIQUE,
 redeemed INTEGER NOT NULL,
 PRIMARY KEY(code_id,rider)
);
--> statement-breakpoint
CREATE TABLE redeem_attempts (
 rider TEXT PRIMARY KEY,
 since INTEGER NOT NULL,
 attempts INTEGER NOT NULL
);
