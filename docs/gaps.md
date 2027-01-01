# Gaps

Where the project doesn't meet [the standards](standards.md) yet, found on 2027-01-01. This is a
first look, not the full code review. Remove a line when it is fixed, and this file when it is empty.

## Checks

- No formatter and no linter.
- Nothing runs before a commit.
- No GitHub Actions, so a pull request can merge with failing tests.
- `main` is not protected. GitHub offers that for private repositories only on a paid plan. Without
  it, the checks can warn but not block.
- `npm run deploy` doesn't run the tests.
- No scan for leaked keys, and no regular check for outdated or unsafe packages.

## Code

- **Copied logic:** `useDays.ts`, `useWork.ts`, `api.ts` and `summary/period.ts` are almost the same in
  `src/web` and `mobile/src`.
- **Shared code in the wrong place:** Android imports `i18n.ts` and `format.ts` from `src/web`.
- **Clock inside the logic:** `auth.ts`, `days.ts`, `work.ts` and `notify.ts` in `src/server` read the
  time themselves.
- **Unchecked data:** both `api.ts` files trust the server's replies with casts. Saved JSON is trusted
  in `server/work.ts`, `server/notify.ts` and `web/celebration/useCelebration.ts`.
- **Hidden errors:** if Together's server doesn't answer, `useWork.ts` says nothing, and neither does
  `useDays.ts` once days have loaded. Nobody can tell that the data is old.
- **Animations on Android** ignore the phone's reduced motion setting.
- **Long files that mix several jobs:** for example `mobile/src/summary/charts.tsx` (389 lines).

## Tests

- Android's Summary has no tests. The web one does.
- Android's tests don't fix a time zone, so results could differ between computers.

## Running it

- Nobody is told when the server fails. Errors only show while someone is watching the logs.
- No automatic backups, and undoing a release was never practiced.
- One lost phone can't be signed out alone.
- No browser protection headers, such as a content security policy.
