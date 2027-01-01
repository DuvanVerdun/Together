# Together

Before you change code, read [docs/standards.md](docs/standards.md). The README lists the other docs.

## Branches

Give branches a short, descriptive name of the work or its purpose, for example `journal` or
`fix-sleep-times`. Never use a `claude/` prefix or any similar tool or author prefix.

Once a branch is merged into `main` and nothing uses it anymore, delete it on GitHub and on the
user's computer. Before deleting one that isn't merged, ask.

## Pull requests

Give pull requests a title that says what changes for the people using or building the app, clear
enough to understand without opening it. When you mention one, say what it does, not only its number.

## Follow through

Finish the job, including the routine steps that naturally come after it. If a step is safe, easy to
undo, and you have the access, do it and say so, instead of telling the user to do it. Ask first only
when a step is risky, hard to undo, or a real choice for the user. If you can't do a step, say why.

## Working with the user

- Use short, simple wording, and lead with the result.
- Keep small requests small: change only what was asked.
- For a bigger visual change, show a design or a few options before building it.
- The user tests on localhost and in Expo Go before a merge or a release. Before asking them to test,
  put their computer on the right branch, pulled and ready to run.
- Wait for their go-ahead to merge or deploy.
- After a merge, pull `main` on their computer.
- Deploy the web app and server first, then build the Android app.

## Code

- **Web and Android match.** A change to a screen usually needs both `src/web` and `mobile/src`, which
  use the same file names. If it is only for one of them, say so.
- **Shared code lives once.** The data model and the math go in `src/shared`. Android also reuses
  `src/web/i18n.ts` and `src/web/format.ts`. Don't copy any of it into `mobile`.
- **All text is in English and Spanish**, in `src/web/i18n.ts`. Components read it with `usePrefs()`.
- **Colors come from the theme**: the variables in `src/web/styles.css` and `mobile/src/theme.ts`.
  Check light and dark, blue and pink.
- **The server checks every input**, with the shared schemas, even when the app already does.
- **Migrations only add.** Never edit one that exists. Saved data must survive, and older Android
  builds must keep working with the new server.
- **Keep it small and plain**: clear names, small functions, named constants instead of loose numbers,
  and no new dependency without a good reason. Delete code that nothing uses.
- **Comments are short** and say why, or what the name can't.
- **Style**: no semicolons, single quotes, two spaces, named exports.
- **Tests sit next to the code** (`*.test.ts`, `*.test.tsx`). Cover new behavior, and run
  `npm run check` before a pull request, also inside `mobile` when shared or Android code changed.
- **Update the README** when what the app does, or how to run it, changes.
- **Commits** start with a type, such as `feat:`, `fix:` or `docs:`, and say what changes for people.
- **Never commit passwords or private keys.** Local ones go in `.dev.vars`.
