# Testing

Tests let us change code without fear. Test what the app promises, not how the code is written.

## Run them

| Command                     | What it runs                                             |
| --------------------------- | -------------------------------------------------------- |
| `npm run check`             | Everything: format, lint, types, all tests and the build |
| `npm test`                  | All tests, web and Android                               |
| `npm run test:watch`        | Tests again as you edit                                  |
| `npx vitest run src/server` | Only one folder or file                                  |

## What to test, and how

| Part     | How we test it                                                        | Always cover                                          |
| -------- | --------------------------------------------------------------------- | ----------------------------------------------------- |
| `shared` | Call the function, compare the result                                 | Empty data, limits, midnight, month and year ends     |
| `server` | Real requests to the real app, on a throwaway database (`testing.ts`) | Not signed in, bad input, the other person's data     |
| `client` | Run the hook or function with a fake `Platform`                       | Order of changes, and no connection                   |
| `web`    | Use the screen as a person would, with `test/fakeApi.ts`              | What people see and press, and a save that fails      |
| `mobile` | The same, with React Native Testing Library                           | What differs from web: keyboard, back button, leaving |

## Rules

- Tests sit next to the code: `day.ts` and `day.test.ts`.
- The name says the behavior: "keeps past plans read only".
- Find things on screen by their role or text, not by CSS class.
- Fake only what is outside our code: network, clock, device. Don't fake our own functions.
- Each test sets up what it needs and works alone, in any order.
- Never wait for real time. Use fake timers or pass the time in.
- A bug fix starts with a test that fails.
- A test that fails sometimes is a bug. Fix it, don't run it again until it passes.
- We don't chase a coverage number. Every rule in the README should have a test.

Root tests run at UTC-3, where Together is used, so days match on every computer.

## Before a merge

1. The checks pass.
2. New behavior has tests.
3. A visual change was seen in light and dark, blue and pink, English and Spanish, phone and computer.
4. A migration was run on a local database that already had data.
