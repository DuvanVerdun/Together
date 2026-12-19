-- Two lists of short entries per day, saved as JSON text. Additive only: existing rows and
-- columns are untouched, and every existing day starts with two empty lists.
ALTER TABLE days ADD COLUMN gratitude TEXT NOT NULL DEFAULT '[]';
ALTER TABLE days ADD COLUMN wins TEXT NOT NULL DEFAULT '[]';
