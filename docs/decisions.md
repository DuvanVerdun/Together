# Decisions

The big choices, so nobody has to guess why or repeat the discussion. Add one when a choice is hard to
undo or would surprise a newcomer. If a choice changes, update it here: Git keeps the old one.

## Two fixed accounts

- **Choice:** The two accounts come from configuration, with passwords as secrets.
- **Why:** Together is for exactly two people, so sign-up and a users table would be extra weight.
- **Cost:** A third person would mean real changes, because the code relies on "the other person".

## One set of logic, two apps

- **Choice:** The data model and the math live once, in `src/shared`, and the state and texts of the apps in
  `src/client`. Web and Android have their own
  screens, with the same file names.
- **Why:** Both must show the same numbers, and each should feel right on its device.
- **Cost:** A change to a screen is made twice.

## A copy of the work time

- **Choice:** The server keeps a copy of the ExecutionOS sessions, and downloads them again only when
  their count or total time changes.
- **Why:** The time shows at once, even if ExecutionOS doesn't answer, and each session read there has a cost.
- **Cost:** An edit that leaves both totals the same is not noticed.

## A day is a local date

- **Choice:** The app decides which day it is, as `YYYY-MM-DD`. For what can only be written today, the
  server accepts yesterday to tomorrow in UTC.
- **Why:** "Today" is the day where the person is, and the server doesn't know where that is.
- **Cost:** The server's limit is loose by a day on each side.

## The database only grows

- **Choice:** Migrations only add tables, or columns with a default or empty value.
- **Why:** Saved days must survive, old Android apps stay in use, and a release must be easy to undo.
- **Cost:** Unused parts stay, such as the `proofs` and `behavior` tables and the `work_min` column.
