-- "Same condition, new behavior": one tree of skills per person, saved as a whole.
-- Only adds a table: nothing that is already saved changes.
CREATE TABLE behavior (
  user_id  TEXT    PRIMARY KEY,
  data     TEXT    NOT NULL, -- JSON list of skills
  saved_at INTEGER NOT NULL
);
