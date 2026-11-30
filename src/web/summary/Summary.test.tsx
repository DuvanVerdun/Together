import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { emptyDay } from '../../shared/day'
import { indexDays } from '../../shared/stats'
import { renderUI } from '../test/render'
import { Summary } from './Summary'

const days = indexDays([
  { ...emptyDay('2026-03-01'), workMin: 300 },
  {
    ...emptyDay('2026-03-09'),
    workMin: 120,
    sleep: { start: '23:00', end: '07:00' },
    meals: { breakfast: 'good', lunch: 'good', dinner: 'bad' },
    activity: true,
  },
  { ...emptyDay('2026-03-10'), workMin: 90, activity: true },
])

const render = (history = days) =>
  renderUI(<Summary name="Rulitos" days={history} today="2026-03-10" />)

const work = () => within(screen.getByRole('region', { name: 'Time worked' }))
const habit = (name: string) => within(screen.getByRole('listitem', { name }))

describe('Summary', () => {
  it('puts work first with its comparison', () => {
    render()
    expect(screen.getByText('Rulitos')).toBeInTheDocument()
    expect(work().getByText('3h 30m')).toBeInTheDocument()
    expect(work().getByText('−1h 30m vs. previous 7 days')).toBeInTheDocument()
    expect(work().getByText('1h 45m per work day')).toBeInTheDocument()
  })

  it('gives each habit one row with its derived numbers', () => {
    render()
    expect(habit('Work').getByText('2 of 7 days')).toBeInTheDocument()
    expect(habit('Sleep').getByText('8h on average')).toBeInTheDocument()
    expect(habit('Sleep').getByText('11:00 PM → 7:00 AM')).toBeInTheDocument()
    expect(habit('Meals').getByText('67% healthy')).toBeInTheDocument()
    expect(habit('Meals').getByText('1 junk · 0 skipped')).toBeInTheDocument()
    expect(habit('Activity').getByRole('img', { name: '2 of 7 days done' })).toBeInTheDocument()
    expect(habit('Meditation').getByText('0m in total')).toBeInTheDocument()
  })

  it('shows streaks, which stay alive while today is pending', () => {
    render()
    expect(habit('Work').getByRole('img', { name: '2 day streak' })).toBeInTheDocument()
    expect(habit('Sleep').getByRole('img', { name: '1 day streak' })).toBeInTheDocument()
    expect(habit('Meditation').getByRole('img', { name: '0 day streak' })).toBeInTheDocument()
    expect(screen.getByText('0 perfect days')).toBeInTheDocument()
  })

  it('switches to 30 days', async () => {
    const { user } = render()
    await user.click(screen.getByRole('button', { name: '30 days' }))
    expect(work().getByText('8h 30m')).toBeInTheDocument()
    expect(habit('Activity').getByText('2 of 30 days')).toBeInTheDocument()
    // No earlier month of data, so no comparison.
    expect(screen.queryByText(/previous 30 days/)).not.toBeInTheDocument()
  })

  it('reads a day from the chart', async () => {
    const { user } = render()
    await user.click(screen.getByRole('button', { name: 'Mon, Mar 9: 2h' }))
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Mon, Mar 9: 2h')
  })

  it('works with no data', () => {
    render(new Map())
    expect(screen.getAllByText('No data yet')).toHaveLength(2)
  })
})
