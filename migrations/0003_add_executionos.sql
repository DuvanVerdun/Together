CREATE TABLE executionos_links (
  user_id    TEXT    PRIMARY KEY,
  key        TEXT    NOT NULL,
  username   TEXT    NOT NULL,
  sessions   TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'ok',
  checked_at INTEGER NOT NULL
);
