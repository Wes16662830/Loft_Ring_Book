-- OudeLuck Loft Book — Cloudflare D1 (SQLite) schema.
-- Idempotent (IF NOT EXISTS): safe to run on every deploy. D1 enforces foreign keys.

-- Breeding boxes in the loft (L1–L12, R1–R12, E1–E12, Race 1…). Add and rename freely.
CREATE TABLE IF NOT EXISTS boxes (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  section     TEXT NOT NULL DEFAULT 'Other',
  sort_order  INTEGER NOT NULL DEFAULT 0,
  active      INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  notes       TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS boxes_name_key ON boxes (lower(name));

CREATE TABLE IF NOT EXISTS seasons (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  year        INTEGER NOT NULL CHECK (year BETWEEN 1900 AND 2200),
  is_active   INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS seasons_one_active ON seasons (is_active) WHERE is_active = 1;

-- Ring numbers issued to the loft, e.g. ZA BORD 2026 3901–4000. Gaps are computed inside these.
CREATE TABLE IF NOT EXISTS ring_sequences (
  id          TEXT PRIMARY KEY,
  country     TEXT NOT NULL DEFAULT 'ZA',
  code        TEXT NOT NULL,
  year        INTEGER NOT NULL,
  start_no    INTEGER NOT NULL CHECK (start_no >= 0),
  end_no      INTEGER NOT NULL,
  notes       TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (end_no >= start_no)
);

CREATE TABLE IF NOT EXISTS birds (
  id            TEXT PRIMARY KEY,
  -- Ring: country, number, letters, year — "ZA 3979 BORD 2026". All null for name-only birds.
  ring_country  TEXT,
  ring_number   INTEGER CHECK (ring_number >= 0),
  ring_code     TEXT,
  ring_year     INTEGER CHECK (ring_year BETWEEN 1900 AND 2200),
  name          TEXT,
  sex           TEXT NOT NULL DEFAULT 'unknown' CHECK (sex IN ('cock', 'hen', 'unknown')),
  colour        TEXT,
  hatch_date    TEXT,
  sire_id       TEXT REFERENCES birds(id) ON DELETE SET NULL,
  dam_id        TEXT REFERENCES birds(id) ON DELETE SET NULL,
  clutch_id     TEXT REFERENCES clutches(id) ON DELETE SET NULL,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'lost', 'dead')),
  notes         TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (ring_number IS NOT NULL OR trim(coalesce(name, '')) <> ''),
  CHECK (sire_id IS NULL OR sire_id <> id),
  CHECK (dam_id IS NULL OR dam_id <> id)
);
-- A ring is unique per country/letters/year. coalesce() so a missing part can't hide a duplicate.
CREATE UNIQUE INDEX IF NOT EXISTS birds_ring_key ON birds (
  upper(coalesce(ring_country, '')), ring_number, upper(coalesce(ring_code, '')), coalesce(ring_year, 0)
) WHERE ring_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS birds_sire_idx ON birds (sire_id);
CREATE INDEX IF NOT EXISTS birds_dam_idx ON birds (dam_id);
CREATE INDEX IF NOT EXISTS birds_clutch_idx ON birds (clutch_id);

CREATE TABLE IF NOT EXISTS pairings (
  id          TEXT PRIMARY KEY,
  season_id   TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  pairing_no  INTEGER NOT NULL DEFAULT 1 CHECK (pairing_no >= 1),
  box_id      TEXT REFERENCES boxes(id) ON DELETE SET NULL,
  block       TEXT,
  -- RESTRICT: a bird that is still in a pair can't be deleted; remove it from the pair first.
  cock_id     TEXT NOT NULL REFERENCES birds(id) ON DELETE RESTRICT,
  hen_id      TEXT NOT NULL REFERENCES birds(id) ON DELETE RESTRICT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  notes       TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (cock_id <> hen_id)
);
CREATE INDEX IF NOT EXISTS pairings_season_idx ON pairings (season_id, pairing_no);
CREATE INDEX IF NOT EXISTS pairings_cock_idx ON pairings (cock_id);
CREATE INDEX IF NOT EXISTS pairings_hen_idx ON pairings (hen_id);

-- One round (nest) of a pair. Youngsters link here via birds.clutch_id.
-- Deleting a pair or round keeps the youngsters (sire/dam stay set) but unlinks the round.
CREATE TABLE IF NOT EXISTS clutches (
  id          TEXT PRIMARY KEY,
  pairing_id  TEXT NOT NULL REFERENCES pairings(id) ON DELETE CASCADE,
  round_no    INTEGER NOT NULL CHECK (round_no >= 1),
  laid_date   TEXT,
  notes       TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (pairing_id, round_no)
);

-- Timestamped comments on a bird or a pair.
CREATE TABLE IF NOT EXISTS comments (
  id          TEXT PRIMARY KEY,
  bird_id     TEXT REFERENCES birds(id) ON DELETE CASCADE,
  pairing_id  TEXT REFERENCES pairings(id) ON DELETE CASCADE,
  body        TEXT NOT NULL CHECK (trim(body) <> ''),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK ((bird_id IS NULL) <> (pairing_id IS NULL))
);
CREATE INDEX IF NOT EXISTS comments_bird_idx ON comments (bird_id);
CREATE INDEX IF NOT EXISTS comments_pairing_idx ON comments (pairing_id);

-- One-off data updates that have been applied (see db/update/), so each runs only once.
CREATE TABLE IF NOT EXISTS data_updates (
  id          TEXT PRIMARY KEY,
  applied_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ---------------------------------------------------------------------------------------------
-- Race results pulled from Benzing Live (read-only copies; re-synced from Benzing, never edited here).
-- One row per race or training toss of the club.
CREATE TABLE IF NOT EXISTS races (
  id              INTEGER PRIMARY KEY,          -- Benzing race id
  season          INTEGER NOT NULL,             -- racing season (year)
  kind            TEXT NOT NULL DEFAULT 'race' CHECK (kind IN ('race', 'training')),
  name            TEXT NOT NULL,
  race_date       TEXT NOT NULL,                -- YYYY-MM-DD
  liberation_time TEXT,
  age_category    TEXT,                         -- Benzing: D = old birds, M = young birds
  status          TEXT,
  min_distance_km REAL,
  max_distance_km REAL,
  birds_basketed  INTEGER,                      -- whole club
  fanciers        INTEGER,
  arrivals_total  INTEGER,                      -- whole club, birds clocked
  winner_speed    REAL,                         -- m/min of the first bird
  loft_basketed   INTEGER,                      -- birds this loft sent (0 when none clocked: unknown)
  synced_at       TEXT
);
CREATE INDEX IF NOT EXISTS races_season_idx ON races (season, race_date);

-- This loft's clockings. Linked to birds by ring, not by id, so a bird added later links by itself.
CREATE TABLE IF NOT EXISTS race_arrivals (
  race_id       INTEGER NOT NULL REFERENCES races(id) ON DELETE CASCADE,
  ring          TEXT NOT NULL,                  -- as Benzing writes it: ZA-2025-BORD-3404
  ring_country  TEXT,
  ring_year     INTEGER,
  ring_code     TEXT,
  ring_number   INTEGER,
  rank          INTEGER NOT NULL,               -- club position (unique)
  speed         REAL NOT NULL,                  -- m/min
  distance_km   REAL,
  arrival_day   INTEGER,
  arrival_time  TEXT,
  loft_order    INTEGER,                        -- nth bird home for this loft
  PRIMARY KEY (race_id, ring)
);
CREATE INDEX IF NOT EXISTS race_arrivals_ring_idx ON race_arrivals (ring_number, ring_year);

-- One-loft race (OLR) entries per racing season: a bird (or an open slot) at a race, in a team.
-- Linked birds are not counted as lost when absent from club races that season.
CREATE TABLE IF NOT EXISTS olr_entries (
  id          TEXT PRIMARY KEY,
  season      INTEGER NOT NULL,
  name        TEXT,              -- the race / loft, e.g. "Diaz Challenge"
  team        TEXT,
  bird_id     TEXT REFERENCES birds(id) ON DELETE SET NULL,
  ring_text   TEXT,              -- ring as written when no bird is linked (e.g. "2027")
  bird_name   TEXT,              -- the bird's name at the race
  strain      TEXT,
  stocktake   TEXT,
  notes       TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS olr_entries_bird_idx ON olr_entries (bird_id);
