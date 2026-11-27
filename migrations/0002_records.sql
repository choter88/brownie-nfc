-- People, providers, homes, systems, logs, photos and sign-in (spec section 6).
-- The invites table arrives in Phase 3 and ai_usage in Phase 4, with the features that use them.
--
-- Lists of allowed words such as log types and grant scopes are not written as CHECK rules here.
-- SQLite cannot change a CHECK rule without rebuilding the table, and these lists will grow.
-- The program only ever writes the words its TypeScript types allow.

CREATE TABLE people (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  name TEXT,
  phone TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  phone TEXT,
  created_at INTEGER NOT NULL
);

-- role is 'owner' or 'tech'.
CREATE TABLE provider_members (
  provider_id TEXT NOT NULL REFERENCES providers (id),
  person_id TEXT NOT NULL REFERENCES people (id),
  role TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (provider_id, person_id)
);
-- Stage 0: a person works for at most one provider. This is an index rather than part of the
-- table so a later migration can drop it without rebuilding the table.
CREATE UNIQUE INDEX provider_members_one_provider ON provider_members (person_id);

-- A home. It has no owner until the homeowner claims it (Phase 3).
CREATE TABLE places (
  id TEXT PRIMARY KEY,
  label TEXT,
  owner_person_id TEXT REFERENCES people (id),
  created_by_provider_id TEXT NOT NULL REFERENCES providers (id),
  created_at INTEGER NOT NULL,
  claimed_at INTEGER
);

-- Kinds of system. A system points at one exact row, so a later version never changes it.
CREATE TABLE kinds (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  version INTEGER NOT NULL,
  name TEXT NOT NULL,
  definition TEXT NOT NULL CHECK (json_valid(definition)),
  created_at INTEGER NOT NULL,
  UNIQUE (slug, version)
);

-- The file itself is in R2 under the same id. bytes is its size.
CREATE TABLE photos (
  id TEXT PRIMARY KEY,
  uploaded_by_person_id TEXT NOT NULL REFERENCES people (id),
  bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- One system. service_provider_id is the provider that holds the service button.
CREATE TABLE things (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places (id),
  kind_id TEXT NOT NULL REFERENCES kinds (id),
  name TEXT NOT NULL,
  details TEXT NOT NULL CHECK (json_valid(details)),
  unit_photo_id TEXT NOT NULL REFERENCES photos (id),
  label_photo_id TEXT REFERENCES photos (id),
  service_provider_id TEXT REFERENCES providers (id),
  created_by_provider_id TEXT NOT NULL REFERENCES providers (id),
  created_at INTEGER NOT NULL
);

-- Rebuild tags so that thing_id must name a real system. SQLite cannot add a foreign key to an
-- existing table, so a new table is made, the rows are copied, and it takes the old one's place.
-- Every tag, every counter and every simulated chip counter is kept. Unexpired tap passes are
-- dropped, which only means the next tap issues a new one. The tag link format and key
-- derivation are not touched.
CREATE TABLE tags_new (
  uid TEXT PRIMARY KEY CHECK (length(uid) = 14),
  key_version INTEGER NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('simulated', 'hand', 'factory')),
  status TEXT NOT NULL DEFAULT 'blank' CHECK (status IN ('blank', 'active', 'retired')),
  last_counter INTEGER NOT NULL DEFAULT 0,
  thing_id TEXT REFERENCES things (id),
  created_at INTEGER NOT NULL,
  -- A blank tag is linked to nothing. An active tag is linked to a system.
  CHECK (status != 'blank' OR thing_id IS NULL),
  CHECK (status != 'active' OR thing_id IS NOT NULL)
);
INSERT INTO tags_new (uid, key_version, source, status, last_counter, thing_id, created_at)
  SELECT uid, key_version, source, status, last_counter, thing_id, created_at FROM tags;
-- The database checks every row that points at tags as the old table is dropped, so those rows
-- are moved out of the way during the swap and the chip counters are put back afterwards.
CREATE TABLE sim_tags_saved AS SELECT uid, counter FROM sim_tags;
DELETE FROM sim_tags;
DELETE FROM tap_passes;
DROP TABLE tags;
ALTER TABLE tags_new RENAME TO tags;
INSERT INTO sim_tags (uid, counter) SELECT uid, counter FROM sim_tags_saved;
DROP TABLE sim_tags_saved;
-- A system has at most one active tag. A retired tag may still name the system it was on.
CREATE UNIQUE INDEX tags_one_active_per_thing ON tags (thing_id) WHERE status = 'active';

-- A provider's relationship with a system. scope is 'service' and granted_by is 'setup' in Stage 0.
CREATE TABLE grants (
  id TEXT PRIMARY KEY,
  thing_id TEXT NOT NULL REFERENCES things (id),
  provider_id TEXT NOT NULL REFERENCES providers (id),
  scope TEXT NOT NULL,
  granted_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX grants_by_thing ON grants (thing_id);

-- The history of a system. type is 'setup', 'visit', 'service_request' or 'correction'.
CREATE TABLE logs (
  id TEXT PRIMARY KEY,
  thing_id TEXT NOT NULL REFERENCES things (id),
  type TEXT NOT NULL,
  author_person_id TEXT NOT NULL REFERENCES people (id),
  author_provider_id TEXT REFERENCES providers (id),
  raw_note TEXT,
  card TEXT NOT NULL CHECK (json_valid(card)),
  photo_ids TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(photo_ids)),
  verified_on_site INTEGER NOT NULL CHECK (verified_on_site IN (0, 1)),
  tap_started_at INTEGER,
  corrects_log_id TEXT REFERENCES logs (id),
  created_at INTEGER NOT NULL,
  -- A correction always says which entry it corrects, and only a correction does.
  CHECK ((type = 'correction') = (corrects_log_id IS NOT NULL))
);
CREATE INDEX logs_by_thing ON logs (thing_id, created_at);

-- Logs are append-only. No code path can change or remove history (spec section 6).
CREATE TRIGGER logs_no_update BEFORE UPDATE ON logs
BEGIN
  SELECT RAISE(ABORT, 'logs are append-only');
END;
CREATE TRIGGER logs_no_delete BEFORE DELETE ON logs
BEGIN
  SELECT RAISE(ABORT, 'logs are append-only');
END;

-- INSERT OR REPLACE would delete and rewrite an entry without firing the delete trigger, so an
-- insert whose id already exists is quietly skipped instead. ON CONFLICT DO NOTHING, which a
-- second press of Confirm relies on, behaves exactly as before.
CREATE TRIGGER logs_no_replace BEFORE INSERT ON logs
WHEN EXISTS (SELECT 1 FROM logs WHERE id = NEW.id)
BEGIN
  SELECT RAISE(IGNORE);
END;

-- Sign-in codes (spec section 8.1). Only a hash of the code is stored.
CREATE TABLE login_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at INTEGER
);
CREATE INDEX login_codes_by_email ON login_codes (email, created_at);

-- Signed-in browsers. Only a hash of the cookie token is stored.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people (id),
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Kinds at version 1. All six show the same four fields. The ids are fixed so every
-- environment uses the same ones.
INSERT INTO kinds (id, slug, version, name, definition, created_at)
  SELECT column1, column2, 1, column3,
    '{"fields":[{"key":"manufacturer","label":"Manufacturer"},{"key":"model","label":"Model"},{"key":"serial","label":"Serial number"},{"key":"year_made","label":"Year made"}]}',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  FROM (VALUES
    ('e339d82b-e00f-428a-b941-4aa1a474ffc2', 'furnace', 'Furnace'),
    ('c8f16570-f6bb-4752-9084-1eb5e814e717', 'air_conditioner', 'Air conditioner'),
    ('dbfdeee2-dc00-4768-86da-d01780d9be2e', 'heat_pump', 'Heat pump'),
    ('35c4ffd8-dc09-4260-98be-36514cd87472', 'water_heater', 'Water heater'),
    ('15af3a16-6aaa-4599-bb64-0cbec17a1bdf', 'boiler', 'Boiler'),
    ('eef3de5f-d8d2-4b4c-9f83-4fba86349a3b', 'other', 'Other'));
