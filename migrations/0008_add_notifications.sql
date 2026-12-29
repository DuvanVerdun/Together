CREATE TABLE push_tokens (
  token     TEXT PRIMARY KEY,
  user_id   TEXT NOT NULL,
  language  TEXT NOT NULL,
  time_zone TEXT NOT NULL
);

CREATE TABLE notices_sent (
  user_id TEXT NOT NULL,
  date    TEXT NOT NULL,
  kind    TEXT NOT NULL,
  PRIMARY KEY (user_id, date, kind)
);

CREATE TABLE journal_pending (
  user_id TEXT    NOT NULL,
  date    TEXT    NOT NULL,
  kind    TEXT    NOT NULL,
  added   INTEGER NOT NULL,
  due_at  INTEGER NOT NULL,
  PRIMARY KEY (user_id, date, kind)
);
