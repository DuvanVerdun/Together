import type { NoticeLanguage } from '@shared/notices'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { api } from './platform'
import { storage } from './storage'

const BELL_ID = 'meditation'
const TOKEN_KEY = 'together.pushToken'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

/** Keeps scheduling and cancelling in the order they were asked. */
let bell = Promise.resolve()
const next = (task: () => Promise<unknown>) => {
  bell = bell.then(task).then(
    () => {},
    (cause) => console.warn('Could not set the bell', cause),
  )
}

/** Rings at `endsAt`, even with the screen off. */
export function scheduleBell(endsAt: number, title: string) {
  next(async () => {
    await Notifications.setNotificationChannelAsync(BELL_ID, {
      name: 'Meditation',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'bell.wav',
    })
    await Notifications.requestPermissionsAsync()
    await Notifications.scheduleNotificationAsync({
      identifier: BELL_ID,
      content: { title, sound: 'bell.wav' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: endsAt,
        channelId: BELL_ID,
      },
    })
  })
}

export function cancelBell() {
  next(() => Notifications.cancelScheduledNotificationAsync(BELL_ID))
}

/** Asks to hear about your partner. Does nothing until the app is built with Firebase. */
export async function registerPush(language: NoticeLanguage) {
  try {
    await Notifications.setNotificationChannelAsync('partner', {
      name: 'Partner',
      importance: Notifications.AndroidImportance.HIGH,
    })
    const { granted } = await Notifications.requestPermissionsAsync()
    if (!granted) return
    const { data } = await Notifications.getExpoPushTokenAsync({
      // oxlint-disable-next-line typescript/no-unsafe-assignment -- Expo leaves `extra` untyped
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    })
    await api.registerPush(data, language, Intl.DateTimeFormat().resolvedOptions().timeZone)
    await storage.set(TOKEN_KEY, data)
  } catch (cause) {
    console.warn('Push notifications are not available', cause)
  }
}

/** Stops notifying this phone. Call it while still signed in. */
export async function unregisterPush() {
  const token = await storage.get(TOKEN_KEY)
  if (token) await api.removePush(token).catch(() => {})
}
