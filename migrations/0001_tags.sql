-- The tag registry (spec sections 5 and 6).
CREATE TABLE tags (
  uid TEXT PRIMARY KEY CHECK (length(uid) = 14),
  key_version INTEGER NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('simulated', 'hand', 'factory')),
  status TEXT NOT NULL DEFAULT 'blank' CHECK (status IN ('blank', 'active', 'retired')),
  last_counter INTEGER NOT NULL DEFAULT 0,
  thing_id TEXT,
  created_at INTEGER NOT NULL
);

-- A simulated chip's own read counter. Kept apart from tags.last_counter on purpose:
-- one is what the chip has counted, the other is what the server has accepted.
CREATE TABLE sim_tags (
  uid TEXT PRIMARY KEY REFERENCES tags (uid),
  counter INTEGER NOT NULL DEFAULT 0
);

-- Tap passes (spec section 5.7). Only the hash of the cookie token is stored.
CREATE TABLE tap_passes (
  token_hash TEXT PRIMARY KEY,
  tag_uid TEXT NOT NULL REFERENCES tags (uid),
  counter INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
