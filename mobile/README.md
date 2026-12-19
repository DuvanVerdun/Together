# AccPal mobile

Android app for AccPal, built with Expo. It talks to the same server and the same database as the web app, so both of you see the same data.

It reuses the web app's shared code from `../src/shared`, plus `../src/web/i18n.ts` and `../src/web/format.ts`.

## Screens

Today, Journal and Summary (same as the web app). The journal and the plan can only be written
for today; past days are read only. Deploy the server first: a build that is newer than the server
cannot save a journal.

## Before the first build

1. Open `eas.json` and put the real AccPal address in `EXPO_PUBLIC_API_URL`, with no trailing slash.
2. Create a free account at expo.dev.

## Build the APK

```powershell
npm install
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

When the build ends, EAS prints a link. Open it on the phone, download the APK and install it.

The first build asks to create the project and an Android signing key. Say yes to both. Keep using the same Expo account so later builds update the installed app.

## Develop

```powershell
npm run check
```

Runs the typecheck and the tests.

To try it on a phone, use a development build or Expo Go: `npx expo start`. The server address still comes from `EXPO_PUBLIC_API_URL`.

## If login does not stick

The app keeps you signed in with the server's cookie. If Android drops it after closing the app, the server needs a small token login. Tell Claude and it will add it.
