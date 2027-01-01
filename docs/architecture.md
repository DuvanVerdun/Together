# Architecture

Together is one server, one database and two apps that share their logic.

```
 Web app (src/web) ───┐                       ┌── D1 database
                      ├── /api (src/server) ──┼── ExecutionOS (work time, read only)
 Android (mobile) ────┘                       └── Expo push (notifications)

          src/client: the state and the numbers both apps show
          src/shared: data model and math, used by all three
```

The server and the web app are one Cloudflare Worker at one address. Paths under `/api` reach the
server; the rest is the web app.

## The parts

| Folder       | Its job                                                                 | It must not                                             |
| ------------ | ----------------------------------------------------------------------- | ------------------------------------------------------- |
| `src/shared` | Data model, input rules, all the math                                   | Use React, the database or the clock                    |
| `src/client` | What both apps share: data, state, texts, what each Summary panel shows | Draw anything, or use the browser or the phone directly |
| `src/server` | Sign-in, saving and reading, work time, notifications                   | Know about screens                                      |
| `src/web`    | The web app                                                             | Import from `src/server`                                |
| `mobile/src` | The Android app, with the same file names                               | Copy logic that could be shared                         |
| `migrations` | Changes to the database, in order                                       | Edit or remove an old one                               |

`src/client` reaches the device through a `Platform`, which each app gives it in `platform.ts`.

Inside each app:

- `cards/`: the plan, the journal lists and the five habits.
- `summary/`: the Summary screen and its charts.
- `celebration/`: the perfect day animation.
- `components/`: layout, navigation, sign-in and settings.

Inside `src/client`:

- `api.ts`: the only file that talks to the server. It checks every reply.
- `useDays.ts`, `useWork.ts`, `useHistories.ts`: the state behind the screens.
- `summary/`: what each Summary tab shows, worked out before anything is drawn.
- `i18n.ts` and `format.ts`: texts, dates and times.

Web colors live in `src/web/styles.css`, Android colors in `mobile/src/theme.ts`.

## How data flows

**Saving a habit**

1. The screen calls `save(date, patch)` with only what changed.
2. `useDays` shows it at once, then sends the changes one at a time, in order.
3. The server checks the patch with `dayPatchSchema` and writes only those columns.
4. If the save fails, the app says so and loads the saved days again.
   If loading fails, it keeps the last days and says they may be old.
5. The partner's phone hears about it after the reply. A failed notification never fails the save.

**Work time**

1. An open app asks for a sync when it opens, when you come back to it, and once a minute.
2. The server asks ExecutionOS for the totals, at most every 30 seconds per person.
3. It downloads the sessions only if the totals changed, and keeps a copy.
4. Each app adds the sessions to the days, in the local time of whoever is looking.

**Every minute**, the server sends journal notifications that have been quiet for 5 minutes. Every
10 minutes, if a phone is registered, it also looks for new work.

**Progress, streaks and Summary** are never saved. The apps work them out from the days, with
`src/shared/stats.ts`, `insights.ts` and `journal.ts`.

## Where new code goes

| You are adding                    | Put it in                                                                |
| --------------------------------- | ------------------------------------------------------------------------ |
| A rule or a calculation           | `src/shared`, as a pure function with a test                             |
| A field on a day                  | A new migration, `shared/day.ts`, `server/store.ts` and `server/days.ts` |
| State or a request both apps need | `src/client`, with a test                                                |
| A new address in the API          | `src/server`, then `src/client/api.ts`                                   |
| A text                            | `src/client/i18n.ts`, in both languages                                  |
| A screen or a card                | The same file name in `src/web` and `mobile/src`                         |
| Another outside service           | Its own file in `src/server`, as `executionos.ts` does                   |
