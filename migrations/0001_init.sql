-- One row per person per day. That is the whole data model.
CREATE TABLE days (
  user_id        TEXT    NOT NULL,
  date           TEXT    NOT NULL,
  work_min       INTEGER NOT NULL DEFAULT 0,
  sleep_start    TEXT,
  sleep_end      TEXT,
  breakfast      TEXT,
  lunch          TEXT,
  dinner         TEXT,
  activity       INTEGER NOT NULL DEFAULT 0,
  activity_note  TEXT    NOT NULL DEFAULT '',
  meditation_min INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, date)
);

-- Optional screenshots (compressed in the browser before upload).
CREATE TABLE proofs (
  user_id TEXT NOT NULL,
  date    TEXT NOT NULL,
  kind    TEXT NOT NULL,
  mime    TEXT NOT NULL,
  data    BLOB NOT NULL,
  PRIMARY KEY (user_id, date, kind)
);

-- Used to slow down password guessing.
CREATE TABLE login_failures (
  user_id TEXT    NOT NULL,
  at      INTEGER NOT NULL
);
