import { act, renderHook } from '@testing-library/react-native'
import * as Notifications from 'expo-notifications'
import { useMeditation } from './useMeditation'

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

const wait = (minutes: number) => act(() => jest.advanceTimersByTimeAsync(minutes * 60_000))

it('schedules the bell and adds the minutes when the time is up', async () => {
  const onSat = jest.fn()
  const { result } = await renderHook(() => useMeditation('pal1', true, 'Done', onSat))
  await act(() => result.current.start('2026-03-10', 5))
  await wait(5.05)

  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled()
  expect(onSat).toHaveBeenCalledWith('2026-03-10', 5)
})

it('cancels the bell when stopped early', async () => {
  const onSat = jest.fn()
  const { result } = await renderHook(() => useMeditation('pal2', true, 'Done', onSat))
  await act(() => result.current.start('2026-03-10', 10))
  await wait(2.5)
  await act(() => result.current.stop())

  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalled()
  expect(onSat).toHaveBeenCalledWith('2026-03-10', 2)
})
