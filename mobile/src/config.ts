/** Where the Together server lives, set at build time in eas.json. */
export const API_URL = String(process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '')
