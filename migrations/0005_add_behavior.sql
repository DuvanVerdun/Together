CREATE TABLE behavior (
  user_id  TEXT    PRIMARY KEY,
  data     TEXT    NOT NULL, -- JSON list of skills
  saved_at INTEGER NOT NULL
);
