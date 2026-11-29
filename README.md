# AccPal

A tiny accountability tracker for two: **work**, **sleep**, **meals**, **physical activity** and
**meditation**. Web and Android from one codebase.

## Run it

```powershell
npm install
```

```powershell
npm run dev
```

Open http://localhost:5173. The first run creates `.dev.vars`: **edit it to set your two names and
local passwords**, then restart.

| Command             | What it does                                                    |
| ------------------- | --------------------------------------------------------------- |
| `npm run seed`      | Fills the **local** database with demo data (replaces what's there) |
| `npm run check`     | Type check and all tests                                        |
| `npm run test:watch`| Tests that re-run as you edit                                   |
| `npm run dev:phone` | Same as `dev`, reachable from your phone on the same Wi-Fi      |
| `npm run deploy`    | Publishes the app (after the one-time setup below)              |

To start with an empty local database, stop the app and delete the `.wrangler` folder.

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

4. Set the five secrets (each command asks for the value). Use strong passwords, and a long random
   text for `SESSION_SECRET`. Until all are set the app answers "Server is not configured".

```powershell
npx wrangler secret put SESSION_SECRET
```

```powershell
npx wrangler secret put PAL1_NAME
```

```powershell
npx wrangler secret put PAL1_PASSWORD
```

```powershell
npx wrangler secret put PAL2_NAME
```

```powershell
npx wrangler secret put PAL2_PASSWORD
```

From then on, `npm run deploy` is the only step. `PAL2` starts with the pink theme.

## Install on Android

Open the published address in Chrome, then menu (⋮) → **Add to Home screen** → **Install**.
It opens full screen like any app and updates itself after each deploy.

## How the inputs work

| Habit      | Input                                      | Counts as done when                |
| ---------- | ------------------------------------------ | ---------------------------------- |
| Work       | Tap `+15m` … `+2h`, or type `1h 20m`       | Any time logged                    |
| Sleep      | Bedtime and wake-up (logged on wake-up day)| Both filled                        |
| Meals      | Per meal: Healthy, Junk or Skipped         | All three eaten (none skipped)     |
| Activity   | One check, optional note                   | Checked                            |
| Meditation | Tap `+1m` … `+15m`, or type `8`            | Any time logged                    |

Sleep and activity accept an optional screenshot (📎) as proof.

## Where things are

```
src/shared   The data model and all the math (used by both sides)
src/server   The API: login, daily logs, screenshots
src/web      The React app: cards/ (inputs), dashboard/, components/
migrations   Database tables
```

Tests sit next to the code they check (`*.test.ts`).
