CREATE TABLE IF NOT EXISTS weekly_reports (
  topic TEXT NOT NULL CHECK (topic IN ('aidc', 'robot', 'ml', 'world')),
  week_start TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_type(payload) = 'object'),
  published_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (topic, week_start)
) WITHOUT ROWID;
