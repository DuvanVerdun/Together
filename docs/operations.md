# Operations

How to release, undo a release, and fix what breaks. First-time setup is in the
[README](../README.md) and the [mobile README](../mobile/README.md).

## Release

`main` is what we release. Merging does not publish anything: someone runs the commands.

1. On `main`, pulled and clean. `npm run deploy` runs every check first and stops if one fails.
2. If there is a new migration, save a [backup](#backups).
3. Publish the server and the web app. This builds, updates the database, then ships the code:

```powershell
npm run deploy
```

4. Open the live app, sign in and save something.
5. Only then, if Android changed, build the APK in `mobile`:

```powershell
npx eas-cli@latest build --platform android --profile preview
```

**The server always goes first.** A new Android app talking to an old server would be refused when it
saves a field the server doesn't know.

**Old Android apps must keep working**, because nobody is forced to update. So:

- Migrations only add, with a default. They never rename or remove.
- The API never removes a field or starts to require a new one.
- An existing field never gets a new kind of value: the apps check each reply and would refuse it.

Two differences are accepted: old apps still offer to edit a past day's plan or to take back a cheer.
The server refuses, and the app shows its save error.

## Undo a release

**Server and web app.** List the versions, then go back to the last good one:

```powershell
npx wrangler deployments list
npx wrangler rollback <version-id>
```

This changes the code, not the database. It is safe because migrations only add, so older code can
still use the newer database. Afterwards, revert the change on `main`, or the next deploy brings it back.

**Android.** Install the previous APK from its EAS build page.

**Data.** Cloudflare can take the database back to an earlier minute: 7 days on the free plan, 30 on
the paid one ([Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)).

```powershell
npx wrangler d1 time-travel restore accpal --timestamp=2027-01-01T12:00:00Z
```

The `Z` means UTC. It **replaces the whole database**, so everything both people saved after that minute is lost. Save a
backup first. The command prints a bookmark that can undo it.

## Backups

```powershell
npx wrangler d1 export accpal --remote --output=backup.sql
```

Save it outside the repository. It holds both people's private journals.

## When something breaks

See live errors with `npx wrangler tail`.

| What you see                            | Likely cause                             | What to do                                                     |
| --------------------------------------- | ---------------------------------------- | -------------------------------------------------------------- |
| The API says "Server is not configured" | A secret is missing                      | Set the three secrets (README, Put it online)                  |
| "Too many attempts" at sign-in          | 10 wrong passwords in 15 minutes         | Wait 15 minutes                                                |
| Work asks for the key again             | Key refused, or `SESSION_SECRET` changed | Paste a new key                                                |
| Work time doesn't move                  | ExecutionOS doesn't answer               | The last copy stays. Look for "Could not read ExecutionOS"     |
| No notifications                        | Permission, Firebase or Expo             | Check the phone's permission, then look for "Could not notify" |
| Android can't save, the web can         | The app is newer than the server         | Deploy the server                                              |
| Everything fails after a deploy         | The new version                          | Undo it first, look for the cause after                        |

After a serious failure, add a test that would have caught it.
