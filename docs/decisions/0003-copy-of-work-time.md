# 0003: Keep a copy of the work time

**Status:** accepted

**Why:** Work time belongs to ExecutionOS. It should show at once, even when ExecutionOS doesn't
answer, and each session we read there costs a read.
**Choice:** The server saves a copy and compares totals first. It downloads the sessions only when the
count or the total time changed.
**Instead of:** Downloading everything each time, or typing the work time by hand.
**Cost:** An edit that leaves both totals the same, such as moving a session to another day, is not
noticed until a total changes.
