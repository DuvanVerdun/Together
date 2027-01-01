# Together

A tiny accountability tracker for Duvanos and Rulitos: **work**, **sleep**, **meals**, **physical
activity** and **meditation**. Web and Android from one codebase.

## Run it

Needs Node 22.13 or newer.

```powershell
npm install
```

```powershell
npm run dev
```

Open http://localhost:5173. Local names and passwords live in `.dev.vars` (created on the first
run from `.dev.vars.example`). Restart after editing it.

| Command              | What it does                                                        |
| -------------------- | ------------------------------------------------------------------- |
| `npm run seed`       | Fills the **local** database with demo data (replaces what's there) |
| `npm run check`      | Type check and all tests                                            |
| `npm run test:watch` | Tests that re-run as you edit                                       |
| `npm run dev:phone`  | Same as `dev`, reachable from your phone on the same Wi-Fi          |
| `npm run deploy`     | Publishes the app (after the one-time setup below)                  |

To start with an empty local database, stop the app and delete the `.wrangler` folder. The demo
data has no work time: that only comes from ExecutionOS.

## The app

- **Today**: the day's plan and the five habits. Every change saves at once.
- **Plan**: write what you will get done (up to 120 characters), any time of day, then check it
  off. Unchecked, it shows as "Not checked yet", and "Written, not checked" once the day is over.
  It is not one of the five habits, so it doesn't change progress or streaks.
- **Journal**: two lists for the day, **I'm grateful for...** and **Daily Wins**. Each starts with
  one line; press Enter (or **Add another**) for more, up to 30 lines of 200 characters. Empty
  lines are dropped. Like the plan, it is not a habit: no progress, no streaks.
- **Past days are read only**: you can write the plan and the journal for today only. Earlier days
  stay as they were (the habits of a past day can still be fixed). Your partner sees your plan and
  journal read only.
- **Summary**: how it went, over 7 days, 30 days or all time (the round filter button), in four tabs:
  - **Overview**: the plans you wrote and how many you did, then one row per habit (key number, a
    dot per day, streak). All time groups plans by month and shows the latest 30 weeks, one column
    each with Monday on top; each habit counts from the first day you did it. Below, the Journal:
    for each list, the total, a shaded dot per day and the last thing you wrote.
  - **Consistency**: a habit score against the period before, your run of good days (3 habits or
    more), your strongest weekday (last 12 weeks), each habit's strength and a 26 week calendar.
    Then how often you wrote (each list, and both) and a calendar of the days you wrote.
  - **Rhythm**: your last 7 days hour by hour (sleep and work), time worked, the hours you work
    most, sleep, meals, activity and meditation. Then how much you wrote each day, per list.
  - **Wins**: everything since the start: totals (journal too), the next milestone of each kind
    (including 10, 50, 100... entries) and your personal bests (most gratitude and wins in a day).
- **You two**: tap a name to see that person's screens (read only). The ring and numbers show their
  progress without leaving yours.
- **Getting around**: on a phone, a floating bar with one icon per screen. On a computer, the sidebar.
- **Settings**: its own screen, with light or dark, blue or pink, English or Spanish, and sign out.
  Saved on each device. Rulitos
  starts in pink.

## Playing together

- **Team flame**: days in a row you **both** did at least 3 habits. It lights up once today
  counts, and an unfinished today doesn't break it.
- **Crown**: worn by whoever did more habits in the last 7 days, today included. Nobody on a tie.
- **Cheer**: on your partner's day, tap **Cheer … on**. They see it on that same day. One cheer per
  day, and it can't be taken back.
- **Perfect day**: all 5 habits start an animation (and a vibration on phones) and turn your ring
  into a star. It plays once per day on each device, for today or yesterday.

## Habits

| Habit      | Input                                       | Counts as done when            |
| ---------- | ------------------------------------------- | ------------------------------ |
| Work       | Nothing: it comes from ExecutionOS          | Any time worked                |
| Sleep      | Bedtime and wake-up (logged on wake-up day) | Both filled                    |
| Meals      | Per meal: healthy, junk or skipped          | All three eaten (none skipped) |
| Activity   | One check, optional note                    | Checked                        |
| Meditation | Tap `+1m` `+5m` `+10m`, or type `8`         | Any time logged                |

## Work time (ExecutionOS)

Each person pastes their key in the Work card and taps **Link**. From then on:

- Opening Together, or coming back to it, updates **both** people (also once a minute while open).
- Each day shows the total of the sessions that ended that day, in your local time. A session from
  23:00 to 02:00 counts on the second day. Running timers don't count.
- Together keeps a copy, so the time shows at once. It is downloaded again only when the number
  of sessions or their total time changes, so deleted sessions disappear too.
- Together asks only for when each session ended and how long it was.
- Keys are stored encrypted and never sent back to a phone or browser. The encryption comes from
  `SESSION_SECRET`: if you change it, paste the keys again.

A key is made in the ExecutionOS repository, from its `firebase` folder:
`node together-key.mjs <email> <service-account-key.json>`. It can only read that person's
sessions, and making a new one stops the old one. Local development talks to the real ExecutionOS
too (read only).

## Put it online (one time, free Cloudflare account)

1. Sign in:

```powershell
npx wrangler login
```

2. Create the database, then paste the printed `database_id` into `wrangler.jsonc`:

```powershell
npx wrangler d1 create accpal
```

3. Publish:

```powershell
npm run deploy
```

4. Set three secrets (each command asks for the value). Use strong passwords, and a long random
   text for `SESSION_SECRET`. Until all are set the app answers "Server is not configured".

```powershell
npx wrangler secret put SESSION_SECRET
```

```powershell
npx wrangler secret put PAL1_PASSWORD
```

```powershell
npx wrangler secret put PAL2_PASSWORD
```

`PAL1` is Duvanos and `PAL2` is Rulitos; the optional `PAL1_NAME` and `PAL2_NAME` secrets rename
them. From then on, `npm run deploy` is the only step.

## Install on Android

Open the published address in Chrome, then menu (⋮) → **Add to Home screen** → **Install**.
It opens full screen like any app and updates itself after each deploy.

## Where things are

```
src/shared        The data model and all the math (used by both sides)
src/server        The API: login, daily logs, work time
src/web           The React app
  cards/          The plan, the journal lists and the five habits
  summary/        The summary screen
  celebration/    The perfect day animation
  components/     Layout, navigation, login, settings
  Icon.tsx        The icon set
  styles.css      Colors for the four themes, and the soft color wash behind everything
migrations        Database tables
```

Tests sit next to the code they check (`*.test.ts`).

## Updating an app that is already in use

Migrations only ever add: the Journal adds two columns to `days` with an empty default, so nothing
that is saved changes. `npm run deploy` applies them before it ships the new code.

- **Order matters**: deploy the web app and server first, then build the Android app. A new Android
  build talking to an old server would be refused when it saves a journal.
- **Old Android builds keep working** with the new server for everything they know. The only
  differences: they still let you edit a past day's plan or take back a cheer, but the server now
  refuses it and the app shows its save error. Update the phone app to get the new screens.

## Branches

Give branches a short, descriptive name of the work or its purpose, for example `journal` or
`fix-sleep-times`. Never use a `claude/` prefix or any similar tool or author prefix.
