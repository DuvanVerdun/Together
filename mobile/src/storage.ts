import AsyncStorage from '@react-native-async-storage/async-storage'

/** Small values kept on this phone only. */
export const storage = {
  get: (key: string) => AsyncStorage.getItem(key).catch(() => null),
  set: (key: string, value: string) => AsyncStorage.setItem(key, value).catch(() => {}),
}
