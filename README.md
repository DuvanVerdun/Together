# AccPal

A tiny accountability tracker for Duvanos and Rulitos: **work**, **sleep**, **meals**, **physical
activity** and **meditation**. Web and Android from one codebase.

## Run it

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

To start with an empty local database, stop the app and delete the `.wrangler` folder.

## The app

- **Today**: the day's plan and the five inputs. Every change saves at once.
- **Plan**: write what you will get done (up to 120 characters), any time of day, then check it
  off. Unchecked, it shows as "Not checked yet", and "Written, not checked" once the day is over.
  It is not one of the five habits, so it doesn't change progress or streaks.
- **Summary**: time worked, then one row per habit (key number, a dot per day, streak), over 7 or
  30 days.
- **You two**: tap a name to see that person's screens (read only). The ring and numbers show their
  progress without leaving yours.
- **Settings**: light or dark, blue or pink, English or Spanish. Saved on each device. Rulitos
  starts in pink.

| Habit      | Input                                       | Counts as done when            |
| ---------- | ------------------------------------------- | ------------------------------ |
| Work       | Tap `+15m` `+30m` `+1h`, or type `1h 20m`   | Any time logged                |
| Sleep      | Bedtime and wake-up (logged on wake-up day) | Both filled                    |
| Meals      | Per meal: healthy, junk or skipped          | All three eaten (none skipped) |
| Activity   | One check, optional note                    | Checked                        |
| Meditation | Tap `+1m` `+5m` `+10m`, or type `8`         | Any time logged                |

Sleep and activity accept an optional screenshot (paperclip) as proof.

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
src/server        The API: login, daily logs, screenshots
src/web           The React app
  cards/          The five inputs
  summary/        The summary screen
  components/     Layout, navigation, login, settings
  Icon.tsx        The icon set
  styles.css      Colors for the four themes
migrations        Database tables
```

Tests sit next to the code they check (`*.test.ts`).
