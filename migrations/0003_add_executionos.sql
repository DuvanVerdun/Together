-- Work time now comes from ExecutionOS (days.work_min is no longer used).
-- One row per linked person: their key and the last copy of their finished sessions.
CREATE TABLE executionos_links (
  user_id    TEXT    PRIMARY KEY,
  key        TEXT    NOT NULL, -- encrypted
  username   TEXT    NOT NULL,
  sessions   TEXT    NOT NULL, -- JSON list of { endedAt, seconds }
  status     TEXT    NOT NULL DEFAULT 'ok', -- how the last check went
  checked_at INTEGER NOT NULL
);
