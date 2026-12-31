CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY,
  reference TEXT NOT NULL,
  created_at TEXT NOT NULL,
  adviser TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  country TEXT NOT NULL,
  topic TEXT NOT NULL,
  timing TEXT NOT NULL,
  message TEXT NOT NULL,
  figures TEXT NOT NULL,
  source TEXT NOT NULL,
  sent INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS enquiries_created ON enquiries (created_at);
CREATE TABLE IF NOT EXISTS clicks (
  day TEXT NOT NULL,
  target TEXT NOT NULL,
  source TEXT NOT NULL,
  total INTEGER NOT NULL,
  PRIMARY KEY (day, target, source)
);
