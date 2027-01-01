# 0001: Two fixed accounts

**Status:** accepted

**Why:** Together is for exactly two people.
**Choice:** The accounts come from configuration (`src/server/users.ts`), with passwords as secrets.
**Instead of:** A users table with sign-up and password recovery, which two people don't need.
**Cost:** Changing a password takes a command. A third person would mean real changes, because much of
the code relies on "the other person".
