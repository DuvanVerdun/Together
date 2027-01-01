# Together mobile

Android app for Together, built with Expo. It talks to the same server and the same database as the web app, so both of you see the same data.

It reuses the shared code from `../src/shared` and `../src/client`.

## Screens

Today, Journal, Summary and Settings (same as the web app). The journal and the plan can only be written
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

Run `npm run check` in the repository folder. It checks the web app, the server and this app.

To try it on a phone with Expo Go, use two terminals, with the phone on the same Wi-Fi.

1. In the repository folder, start the server. It prints a `Network` address, such as `http://192.168.1.20:5173`:

```powershell
npm run dev:phone
```

2. In this folder, start the app with that address, then scan the QR code with Expo Go:

```powershell
$env:EXPO_PUBLIC_API_URL="http://192.168.1.20:5173"; npx expo start
```

Notifications from your partner don't reach Expo Go, and it shows its own icon instead of ours. The choice of
app icon in Settings only shows in the APK.

## If login does not stick

The app keeps you signed in with the server's cookie. If Android drops it after closing the app, the server needs a small token login. Tell Claude and it will add it.
