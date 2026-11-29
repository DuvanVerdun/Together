import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { emptyDay } from '../../shared/day'
import { indexDays } from '../../shared/stats'
import { renderUI } from '../test/render'
import { Dashboard } from './Dashboard'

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

const region = (name: string) => within(screen.getByRole('region', { name }))

describe('Dashboard', () => {
  it('shows the derived numbers for the week', () => {
    renderUI(<Dashboard days={days} today="2026-03-10" />)

    expect(region('Time worked').getByText('3h 30m')).toBeInTheDocument()
    expect(region('Time worked').getByText(/1h 30m less than the previous 7 days/)).toBeVisible()
    expect(region('Average sleep').getByText('8h')).toBeInTheDocument()
    expect(region('Average sleep').getByText('Usually 11:00 PM → 7:00 AM')).toBeInTheDocument()
    expect(region('Healthy meals').getByText('67%')).toBeInTheDocument()
    expect(region('Active days').getByText('2/7')).toBeInTheDocument()
    // A streak that reached yesterday is still alive while today is pending.
    const streaks = region('Streaks').getAllByRole('listitem')
    expect(streaks.map((item) => item.textContent)).toEqual([
      '💼🔥2Work',
      '😴🔥1Sleep',
      '🍽️🔥1Meals',
      '🏃🔥2Activity',
      '🧘0Meditation',
    ])
  })

  it('switches to 30 days', async () => {
    const { user } = renderUI(<Dashboard days={days} today="2026-03-10" />)
    await user.click(screen.getByRole('button', { name: '30 days' }))
    expect(region('Time worked').getByText('8h 30m')).toBeInTheDocument()
    expect(region('Active days').getByText('2/30')).toBeInTheDocument()
    // No earlier month of data, so no comparison.
    expect(screen.queryByText(/previous 30 days/)).not.toBeInTheDocument()
  })

  it('reads a day from the chart', async () => {
    const { user } = renderUI(<Dashboard days={days} today="2026-03-10" />)
    await user.click(screen.getByRole('button', { name: 'Mon, Mar 9: 2h' }))
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Mon, Mar 9: 2h')
  })

  it('works with no data', () => {
    renderUI(<Dashboard days={new Map()} today="2026-03-10" />)
    expect(screen.getAllByText('No data yet')).toHaveLength(2)
  })
})
