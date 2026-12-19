DELETE FROM days;
DELETE FROM proofs;

WITH RECURSIVE
  n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20),
  pals(user_id, o) AS (VALUES ('pal1', 0), ('pal2', 3))
INSERT INTO days (user_id, date, sleep_start, sleep_end, breakfast, lunch, dinner,
                  activity, activity_note, meditation_min, plan, plan_done)
SELECT
  user_id,
  date('{today}', '-' || i || ' days'),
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

INSERT INTO days (user_id, date, sleep_start, sleep_end, breakfast, activity,
                  activity_note, meditation_min, plan)
VALUES ('pal2', '{today}', '23:10', '06:45', 'good', 1, 'Run', 0,
        'Finish the design review and walk for 30 minutes');

-- Journal: a mix of empty, short and long days, so the Summary has something to show.
UPDATE days SET
  gratitude = CASE CAST(strftime('%j', date) AS INTEGER) % 6
    WHEN 0 THEN '[]'
    WHEN 1 THEN json_array('Morning coffee on the balcony')
    WHEN 2 THEN json_array('A long call with my sister', 'Sunshine after a week of rain')
    WHEN 3 THEN json_array('The team stayed late to help me', 'Home-cooked dinner', 'A quiet evening')
    WHEN 4 THEN json_array('Finishing the book I started in March', 'My body feeling strong')
    ELSE json_array('Fresh bread from the corner bakery', 'A message from an old friend', 'Clean sheets', 'Good music on the commute')
  END,
  wins = CASE (CAST(strftime('%j', date) AS INTEGER) + CASE user_id WHEN 'pal1' THEN 0 ELSE 2 END) % 5
    WHEN 0 THEN '[]'
    WHEN 1 THEN json_array('Finished the report before noon')
    WHEN 2 THEN json_array('Held a boundary in a hard meeting', 'Went for a run in the rain')
    WHEN 3 THEN json_array('Cleared my inbox', 'Cooked instead of ordering')
    ELSE json_array('Learned a new React pattern', 'Called mom', 'Slept before midnight')
  END
WHERE date < '{today}';
