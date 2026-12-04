-- Family missions (/missions). Schema only: the family's data is imported separately and never
-- committed, because this repo is public.

CREATE TABLE missionaries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',          -- "Elder", "Sister", or '' for the name tag
  mission TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  start_year INTEGER,
  start_month INTEGER,
  end_year INTEGER,
  end_month INTEGER,
  details TEXT NOT NULL DEFAULT '',
  show_details INTEGER NOT NULL DEFAULT 1,
  photo_key TEXT,                          -- R2 object key, or NULL
  lat REAL,                                -- mission home city; NULL falls back to the areas' center
  lng REAL,
  edit_token_hash TEXT,                    -- SHA-256 hex of the person's edit token; NULL = no link yet
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE areas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  missionary_id TEXT NOT NULL REFERENCES missionaries(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  name TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  lat REAL,
  lng REAL
);

CREATE INDEX areas_by_missionary ON areas (missionary_id, seq);
