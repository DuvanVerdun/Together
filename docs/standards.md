# Standards

How we write code and ship it. These are the rules we aim for, and some are not met yet: see
[gaps.md](gaps.md). New code follows them from day one.

## Code

**Logic and side effects**

- Write logic as pure functions: same input, same output, nothing changed outside.
- Keep the database, network, storage and clock at the edges. Pass their values in, `now` included.
- Keep decisions out of screens. A component shows data and passes on what the person did.
- Don't change values you were given. Return new ones.

**Types and input**

- Strict TypeScript: no `any`, no `@ts-ignore`, and no cast (`as`) to silence an error.
- Anything from outside is unknown until a Zod schema checks it: requests, replies from other
  services, saved JSON.
- The server checks every input, even when the app already did.
- Make wrong states impossible to write. Prefer `{ status: 'ok', data } | { status: 'failed' }` to
  several optional fields.

**Shape**

- One job per function and per file. If its name needs "and", split it.
- Names say what a thing means. Give loose numbers a name, with the unit: `SYNC_EVERY_MS`.
- Return early instead of nesting.
- No copied logic: what web and Android both need goes in `src/shared`. Code that only looks alike can
  stay apart.
- No dead code. Git remembers it.
- Choose the simplest thing that works today. Add a dependency only if writing it ourselves is worse.
- Style: no semicolons, single quotes, two spaces, named exports.

**Errors**

- Never hide an error: tell the person, log it, or recover on purpose and say why in a comment.
- Expected failures, such as a refused key, are return values. Exceptions are for surprises.
- Every call to another service has a time limit.
- Never log passwords, keys, tokens or what someone wrote.

**Comments**

- Say why, or what the name can't. If a comment explains what the code does, make the code clearer.

**Screens**

- All text exists in English and Spanish, in `i18n.ts`. Colors come from the theme: `styles.css` on the
  web, `theme.ts` on Android.
- A change to a screen covers web and Android, or says why not.
- Everything works by keyboard and screen reader, and respects reduced motion.

## Practices

- **Commits are a title only**, such as `feat(frontend): ...`. See [AGENTS.md](../AGENTS.md#commits).
- **Small pull requests, one goal each.** Keep a refactor apart from a change in behavior.
- **Every bug fix brings a test** that fails without the fix.
- **Write down big decisions** in [decisions.md](decisions.md).
- **Every release can be undone.** See [operations.md](operations.md).
- **Docs change with the code**, in the same pull request.
- **Read your own diff** before asking anyone else to.

## Automatic checks

A rule that a machine can check should not depend on memory.

| When                        | What is checked                                        | If it fails                |
| --------------------------- | ------------------------------------------------------ | -------------------------- |
| Every commit                | Format, lint, types and the message                    | The commit isn't made      |
| Every push                  | The same, plus all tests and the web build             | Nothing is pushed          |
| Every push and pull request | The same again on GitHub, plus no leaked keys          | It shows red on GitHub     |
| Merging into `main`         | The GitHub check is green, on top of the latest `main` | The branch can't be merged |

`npm run check` runs them all by hand, except the leaked keys. `npm run format` fixes the format.

- The checks live in `.githooks` and `.github/workflows/check.yml`. `npm install` turns on the first.
- The lint rules are in `.oxlintrc.json`. If one is wrong for a line, turn it off there and say why.
- Never skip the checks with `--no-verify`.
