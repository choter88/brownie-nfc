-- The homeowner side (Stage 0 spec sections 6 and 8.4, Air Concepts demo spec section 5).
-- Additive only: one new table and one new column. No existing row changes.

-- One-time links a homeowner uses to claim a home. Only a hash of each link's token is stored.
CREATE TABLE invites (
  token_hash TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places (id),
  created_by_person_id TEXT NOT NULL REFERENCES people (id),
  sent_to_email TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  claimed_by_person_id TEXT REFERENCES people (id),
  claimed_at INTEGER
);
CREATE INDEX invites_by_place ON invites (place_id);

-- A provider's logo: the name of a file in public/brand/. Without one, pages show the name as text.
ALTER TABLE providers ADD COLUMN logo TEXT;
