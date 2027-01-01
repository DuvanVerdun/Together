import { act, screen } from '@testing-library/react-native'
import { renderUI } from '../../test/render'
import { Opening } from './Opening'

jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn() }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaFrame: () => ({ x: 0, y: 0, width: 390, height: 844 }),
}))

beforeEach(() => void jest.useFakeTimers())
afterEach(() => void jest.useRealTimers())

const wait = (ms: number) => act(async () => void jest.advanceTimersByTime(ms))

describe('loading screen', () => {
  it('leaves once the logo and the name have played', async () => {
    const onDone = jest.fn()
    await renderUI(<Opening ready offline={false} onRetry={jest.fn()} onDone={onDone} />)

    await wait(2300)
    expect(onDone).not.toHaveBeenCalled()
    await wait(100)
    await wait(250)
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('stays, with no loading text, until the app is ready', async () => {
    const onDone = jest.fn()
    await renderUI(<Opening ready={false} offline={false} onRetry={jest.fn()} onDone={onDone} />)
    await wait(10_000)

    expect(onDone).not.toHaveBeenCalled()
    expect(screen.getByText('Together')).toBeOnTheScreen()
    expect(screen.queryByText('Loading…')).toBeNull()
  })

  it('offers to retry with no connection', async () => {
    const onRetry = jest.fn()
    const { user } = await renderUI(
      <Opening ready={false} offline onRetry={onRetry} onDone={jest.fn()} />,
    )
    await wait(2400)

    await user.press(screen.getByText('Retry'))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
