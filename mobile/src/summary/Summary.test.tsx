import { screen } from '@testing-library/react-native'
import { emptyDay, type Day } from '@shared/day'
import { indexDays } from '@shared/stats'
import { renderUI } from '../../test/render'
import { Summary } from './Summary'

const good = { workMin: 60, activity: true, meditationMin: 5 }
const days = indexDays<Day>([
  { ...emptyDay('2026-03-08'), ...good },
  { ...emptyDay('2026-03-09'), ...good },
  { ...emptyDay('2026-03-10'), activity: true },
])

describe('Summary', () => {
  it('shows the run of good days, the week and the share of each habit', async () => {
    await renderUI(<Summary name="Rulitos" days={days} today="2026-03-10" />)

    expect(screen.getByText('Rulitos')).toBeTruthy()
    expect(screen.getByText('good days in a row')).toBeTruthy()
    expect(screen.getByText('Longest: 2 days')).toBeTruthy()
    expect(screen.getByLabelText('3 of 7 days done')).toBeTruthy()
    expect(screen.getAllByText('100%')).toHaveLength(3)
    expect(screen.getAllByText('0%')).toHaveLength(2)
  })

  it('works with no data, in Spanish', async () => {
    await renderUI(<Summary name="Rulitos" days={new Map()} today="2026-03-10" />, 'es')

    expect(screen.getAllByText('—')).toHaveLength(5)
    expect(screen.getByText('buenos días seguidos')).toBeTruthy()
  })
})
