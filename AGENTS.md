# Together

Before you change code, read [docs/standards.md](docs/standards.md). The README lists the other docs.

## Branches

Give branches a short, descriptive name of the work or its purpose, for example `journal` or
`fix-sleep-times`. Never use a `claude/` prefix or any similar tool or author prefix.

Once a branch is merged into `main` and nothing uses it anymore, delete it on GitHub and on the
user's computer. Before deleting one that isn't merged, ask.

## Commits

A title only, with no body and no extra lines such as `Co-Authored-By`:

- `feat(frontend): show the streak on each habit`
- `fix(mobile): keep the keyboard open between lines`

Type: `feat`, `fix`, `refactor`, `test`, `docs`, `style` or `chore`. Area: `frontend`, `mobile`,
`backend` or `shared`; leave it out when the change covers the whole project. Keep the message short,
and say what changes. Squash pull requests when merging, with a title that follows this too.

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
