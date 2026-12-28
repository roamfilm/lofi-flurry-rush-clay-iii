-- Permanent public numbers. Renaming or changing gear never changes a player's ID.
CREATE TABLE rider_numbers (
 player_id INTEGER PRIMARY KEY AUTOINCREMENT,
 rider TEXT NOT NULL UNIQUE
);
--> statement-breakpoint
INSERT INTO rider_numbers(rider)
 SELECT id FROM flurry WHERE id LIKE 'users:%' AND nickname IS NOT NULL ORDER BY rowid;
