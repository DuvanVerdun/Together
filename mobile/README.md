# Together mobile

Android app for Together, built with Expo. It talks to the same server and the same database as the web app, so both of you see the same data.

It reuses the web app's shared code from `../src/shared`, plus `../src/web/i18n.ts` and `../src/web/format.ts`.

## Screens

Today, Journal and Summary (same as the web app). The journal and the plan can only be written
for today; past days are read only. Deploy the server first: a build that is newer than the server
cannot save a journal.

## Before the first build

1. Open `eas.json` and put the real Together address in `EXPO_PUBLIC_API_URL`, with no trailing slash.
2. Create a free account at expo.dev.

## Build the APK

```powershell
npm install
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

When the build ends, EAS prints a link. Open it on the phone, download the APK and install it.

The first build asks to create the project and an Android signing key. Say yes to both. Keep using the same Expo account so later builds update the installed app.

## Notifications

Your partner's cheers, finished habits, plan and journal reach the phone once Firebase is set up. It is free, and needed only once.

1. At console.firebase.google.com create a project and add an Android app with the package `app.together`.
2. Download its `google-services.json` into this folder and commit it.
3. In Project settings, Service accounts, generate a new private key. Keep that file out of the repo.
4. Run `npx eas-cli@latest credentials`, pick Android, then Google Service Account, and upload the key for push notifications (FCM V1).
5. Deploy the server, then build a new APK and install it on both phones.

The text of each notification goes through Expo and Google. The server also asks ExecutionOS for new work every 10 minutes.

## Develop

```powershell
npm run check
```

Runs the typecheck and the tests.

To try it on a phone, use a development build or Expo Go: `npx expo start`. The server address still comes from `EXPO_PUBLIC_API_URL`.

## If login does not stick

The app keeps you signed in with the server's cookie. If Android drops it after closing the app, the server needs a small token login. Tell Claude and it will add it.
