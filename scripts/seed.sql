-- Demo data for local development only. Replaces everything in the LOCAL database.
-- Run with `npm run seed`, which fills in {today} with this computer's date.
DELETE FROM days;
DELETE FROM proofs;

-- The previous 20 days for both pals, with some variety.
WITH RECURSIVE
  n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20),
  pals(user_id, o) AS (VALUES ('pal1', 0), ('pal2', 3))
INSERT INTO days (user_id, date, work_min, sleep_start, sleep_end, breakfast, lunch, dinner,
                  activity, activity_note, meditation_min, plan, plan_done)
SELECT
  user_id,
  date('{today}', '-' || i || ' days'),
  CASE WHEN (i + o) % 7 = 0 THEN 0 ELSE 150 + ((i * 47 + o * 31) % 14) * 15 END,
  printf('%02d:%02d', (22 + (i + o) % 3) % 24, (i * 17 + o) % 60),
  printf('%02d:%02d', 6 + (i + o) % 2, (i * 11 + o * 7) % 60),
  CASE WHEN (i + o) % 9 = 0 THEN 'skipped' ELSE 'good' END,
  CASE WHEN (i + o) % 4 = 0 THEN 'bad' ELSE 'good' END,
  CASE WHEN (i + o) % 5 = 0 THEN 'bad' ELSE 'good' END,
  CASE WHEN (i + o) % 6 = 0 THEN 0 ELSE 1 END,
  CASE WHEN (i + o) % 6 = 0 THEN '' WHEN i % 2 = 0 THEN 'Gym' ELSE 'Run' END,
  CASE WHEN (i + o) % 8 = 0 THEN 0 ELSE 5 + (i + o) % 4 * 3 END,
  CASE (i + o) % 4
    WHEN 0 THEN ''
    WHEN 1 THEN 'Finish the report and call mom'
    WHEN 2 THEN 'Study React for one hour'
    ELSE 'Clean the desk and plan the week'
  END,
  CASE WHEN (i + o) % 4 = 0 OR (i + o) % 5 = 0 THEN 0 ELSE 1 END
FROM n, pals;

-- The second pal has already started today, so there is something to peek at.
INSERT INTO days (user_id, date, work_min, sleep_start, sleep_end, breakfast, activity,
                  activity_note, meditation_min, plan)
VALUES ('pal2', '{today}', 135, '23:10', '06:45', 'good', 1, 'Run', 0,
        'Finish the design review and walk for 30 minutes');
