# 0005: The database only grows

**Status:** accepted

**Why:** Saved days must survive every update, old Android apps stay in use, and a release must be easy
to undo.
**Choice:** Migrations only add tables, or columns with a default or empty value.
**Instead of:** Renaming and removing as the app changes.
**Cost:** Unused parts stay, such as the `proofs` and `behavior` tables and the `work_min` column. The
API also still sends an empty `proofs` list for old apps.
