import { emptyDay, type Day } from '@shared/day'
import { indexDays } from '@shared/stats'
import { screen, within } from '@testing-library/react-native'
import { renderUI } from '../../test/render'
import { Summary } from './Summary'

const days = indexDays<Day>([
  { ...emptyDay('2026-03-08'), plan: 'Call mom', planDone: true },
  { ...emptyDay('2026-03-09'), workMin: 120, activity: true, plan: 'Finish the report' },
  { ...emptyDay('2026-03-10'), workMin: 90, wins: ['Shipped the fix'] },
])
const session = { endedAt: '2026-03-10T15:30:00.000Z', seconds: 90 * 60 }

const render = (history = days) =>
  renderUI(
    <Summary
      days={history}
      partner={new Map()}
      sessions={history.size ? [session] : []}
      today="2026-03-10"
    />,
  )

describe('Summary', () => {
  it('shows the plans, each habit and the journal', async () => {
    await render()
    expect(screen.getByText('1 of 2')).toBeOnTheScreen()
    expect(within(screen.getByLabelText('Work')).getByText('2 of 7 days')).toBeOnTheScreen()
    expect(screen.getByText('Shipped the fix')).toBeOnTheScreen()
  })

  it.each([
    ['Consistency', 'Habit score'],
    ['Rhythm', 'When you work'],
    ['Wins', 'Personal bests'],
  ])('opens %s, with and without data', async (view, panel) => {
    for (const history of [days, new Map<string, Day>()]) {
      const { user, unmount } = await render(history)
      await user.press(screen.getByRole('tab', { name: view }))
      expect(screen.getByText(panel)).toBeOnTheScreen()
      await unmount()
    }
  })
})
