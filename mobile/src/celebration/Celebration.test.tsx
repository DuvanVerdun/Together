import { act, screen } from '@testing-library/react-native'
import { AccessibilityInfo, Animated } from 'react-native'
import { renderUI } from '../../test/render'
import { Celebration, CELEBRATION_MS } from './Celebration'

beforeEach(() => void jest.useFakeTimers())
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('celebration', () => {
  it('stands still when the phone asks for no animations, and still leaves', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    const timing = jest.spyOn(Animated, 'timing')
    const onDone = jest.fn()
    await renderUI(<Celebration onDone={onDone} />)

    expect(screen.getByText('Perfect day')).toBeOnTheScreen()
    expect(timing).not.toHaveBeenCalled()
    await act(async () => jest.advanceTimersByTime(CELEBRATION_MS))
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})
