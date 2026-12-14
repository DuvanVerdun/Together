# AccPal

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
- **Summary**: how it went, over 7 days, 30 days or all time, in four tabs:
  - **Overview**: the plans you wrote and how many you did, then one row per habit (key number, a
    dot per day, streak). All time groups plans by month and shows the latest 30 weeks, one column
    each with Monday on top; each habit counts from the first day you did it.
  - **Consistency**: a habit score against the period before, your run of good days (3 habits or
    more), your strongest weekday (last 12 weeks), each habit's strength and a 26 week calendar.
  - **Rhythm**: your last 7 days hour by hour (sleep and work), time worked, the hours you work
    most, sleep, meals, activity and meditation.
  - **Wins**: everything since the start: totals, the next milestone of each kind and your personal
    bests.
- **Behavior**: *Same condition, new behavior*. A tree of skills, each with the condition you face,
  the behavior you'll try (**B**) and a rep goal (**M**). Log a rep (what you did), add its result
  later, and nest sub-skills as deep as you need. Your tree saves as you edit. Yours and your
  partner's are separate: you can edit only yours, and your partner's is read only. You start
  with a few example skills to edit or delete (your partner sees them on your tab too, until you
  save your own; they are shown, never stored for you). **Import backup** loads the JSON backup file of the
  standalone app, so nothing you tracked there is lost.
- **You two**: tap a name to see that person's screens (read only). The ring and numbers show their
  progress without leaving yours.
- **Settings**: light or dark, blue or pink, English or Spanish. Saved on each device. Rulitos
  starts in pink.

## Playing together

- **Team flame**: days in a row you **both** did at least 3 habits. It lights up once today
  counts, and an unfinished today doesn't break it.
- **Crown**: worn by whoever did more habits in the last 7 days, today included. Nobody on a tie.
- **Cheer**: on your partner's day, tap **Cheer … on**. They see it on that same day.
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

Sleep and activity accept an optional screenshot (paperclip) as proof.

## Work time (ExecutionOS)

Each person pastes their key in the Work card and taps **Link**. From then on:

- Opening AccPal, or coming back to it, updates **both** people (also once a minute while open).
- Each day shows the total of the sessions that ended that day, in your local time. A session from
  23:00 to 02:00 counts on the second day. Running timers don't count.
- AccPal keeps a copy, so the time shows at once even while ExecutionOS is waking up. Each update
  replaces it, so deleted sessions disappear too.
- Keys are stored encrypted and never sent back to a phone or browser. The encryption comes from
  `SESSION_SECRET`: if you change it, paste the keys again.

The keys are created in ExecutionOS: its `INTEGRATION_KEYS` setting on Render. Local development
talks to the real ExecutionOS too (read only); set `EXECUTIONOS_URL` in `.dev.vars` to point
somewhere else.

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
src/shared        The data model and all the math (used by both sides); behavior.ts is the skills tree
src/server        The API: login, daily logs, screenshots, skills
src/web           The React app
  cards/          The plan and the five habits
  summary/        The summary screen
  behavior/       The skills tree (screen, autosave, starter skills in content.ts)
  celebration/    The perfect day animation
  components/     Layout, navigation, login, settings
  Icon.tsx        The icon set
  styles.css      Colors for the four themes, and the soft color wash behind everything
migrations        Database tables
```

Tests sit next to the code they check (`*.test.ts`).
