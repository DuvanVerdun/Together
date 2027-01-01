# Security and privacy

Together holds two people's private lives: sleep, meals, journals. Keep it that way.

## Who can see what

| Data                                | You           | Your partner | Anyone else |
| ----------------------------------- | ------------- | ------------ | ----------- |
| Habits, plan, journal               | Read, write   | Read         | No          |
| Cheer on your day                   | Read          | Read, write  | No          |
| Work sessions: when and how long    | Read          | Read         | No          |
| ExecutionOS key                     | Write only    | No           | No          |
| Both names and default colors       | Read          | Read         | **Read**    |

The sign-in screen shows the names, so they are public to anyone with the address.

The server takes who you are from the session, never from the request. So nobody can write as the other.

## Sign-in

- There are two accounts, and no sign-up. Passwords are Cloudflare secrets, not database rows.
- After 10 wrong passwords in 15 minutes, that account must wait.
- The session is a signed cookie that page scripts can't read, sent only over HTTPS when live. It
  lasts a year and renews when the app opens.
- Signing out clears that device only. Changing a password **does not** sign anyone out.
- **Lost phone:** change `SESSION_SECRET`. It signs out every device, and both people must paste their
  ExecutionOS keys again.

## Secrets

| Secret                         | Lives in                                   |
| ------------------------------ | ------------------------------------------ |
| `SESSION_SECRET`, passwords    | Cloudflare secrets; `.dev.vars` locally    |
| ExecutionOS keys               | The database, encrypted (`vault.ts`)       |
| Firebase private key           | The Expo account, never the repository     |

- **This repository is public**, with its whole history. Never commit a secret, a backup or real saved
  data. If it happens, replace the secret at once: deleting the file is not enough.
- `.dev.vars.example` is for local use only. Never use its values live.
- The Google keys in `executionos.ts` and `google-services.json` are not secrets. They name the
  project, and its own rules protect the data.

## Data that leaves

- **Expo and Google** carry each notification: a name and what happened, never the text of the plan
  or the journal.
- **ExecutionOS** only gives data. We ask when a session ended and how long it was, nothing else.

## Rules for new code

- Every address in the API uses `requireUser`, except sign-in, sign-out and the list of names.
- Check every input with a strict schema, with limits on size.
- Put values in SQL with `?`. Column names never come from a request.
- Add tests for: not signed in, and the other person's data.
- Ask for the least data, and say here if something new leaves.
- Don't send saved text to logs.
