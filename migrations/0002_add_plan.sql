-- The day's plan: what you intend to do, and whether you did it.
ALTER TABLE days ADD COLUMN plan TEXT NOT NULL DEFAULT '';
ALTER TABLE days ADD COLUMN plan_done INTEGER NOT NULL DEFAULT 0;
