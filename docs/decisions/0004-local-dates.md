# 0004: A day is a local date

**Status:** accepted

**Why:** "Today" is the day where the person is, and the server doesn't know where that is.
**Choice:** Days are plain `YYYY-MM-DD` dates chosen by the app. For things that can only be written
today, the server accepts yesterday to tomorrow in UTC. The app is stricter and offers only today.
**Instead of:** Saving exact times and turning them into days on the server.
**Cost:** The server's limit is loose by a day on each side.
