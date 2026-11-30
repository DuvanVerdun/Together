import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { emptyDay } from '../../shared/day'
import { indexDays } from '../../shared/stats'
import { renderUI } from '../test/render'
import { Summary } from './Summary'

const days = indexDays([
  { ...emptyDay('2026-03-01'), workMin: 300, plan: 'Clean the desk', planDone: true },
  {
    ...emptyDay('2026-03-09'),
    workMin: 120,
    sleep: { start: '23:00', end: '07:00' },
    meals: { breakfast: 'good', lunch: 'good', dinner: 'bad' },
    activity: true,
    plan: 'Finish the report',
  },
  { ...emptyDay('2026-03-08'), plan: 'Call mom', planDone: true },
  { ...emptyDay('2026-03-10'), workMin: 90, activity: true, plan: 'Study React' },
])

const render = (history = days) =>
  renderUI(<Summary name="Rulitos" days={history} today="2026-03-10" />)

const plans = () => within(screen.getByRole('region', { name: 'Plans done' }))
const planRows = () => plans().getAllByRole('listitem')
const habit = (name: string) => within(screen.getByRole('listitem', { name }))

describe('Summary', () => {
  it('shows how many plans were done, without judging today yet', () => {
    render()
    expect(screen.getByText('Rulitos')).toBeInTheDocument()
    expect(plans().getByText('1 of 2')).toBeInTheDocument()
  })

  it('lists the plans, newest first, each with how it went', () => {
    render()
    const [today, yesterday, before] = planRows().map((row) => within(row))

    expect(planRows()).toHaveLength(3)
    expect(today!.getByText('Study React')).toBeInTheDocument()
    expect(today!.getByRole('img', { name: 'Not checked yet' })).toBeInTheDocument()
    expect(yesterday!.getByText('Finish the report')).toBeInTheDocument()
    expect(yesterday!.getByRole('img', { name: 'Written, not checked' })).toBeInTheDocument()
    expect(before!.getByText('Sun, Mar 8')).toBeInTheDocument()
    expect(before!.getByRole('img', { name: 'Done' })).toBeInTheDocument()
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
    expect(plans().getByText('2 of 3')).toBeInTheDocument()
    expect(planRows()).toHaveLength(4)
    expect(habit('Activity').getByText('2 of 30 days')).toBeInTheDocument()
  })

  it('shows all time with a row per month of plans', async () => {
    const { user } = render()
    await user.click(screen.getByRole('button', { name: 'All time' }))

    expect(plans().getByText('2 of 3', { selector: '.hero-number' })).toBeInTheDocument()
    const [march, ...others] = planRows()
    expect(others).toHaveLength(0)
    expect(march).toHaveTextContent('March 20262 of 3')
  })

  it('shows all time as 30 weekly dots, each habit counted since it began', async () => {
    const { user } = render()
    await user.click(screen.getByRole('button', { name: 'All time' }))

    // Work began on March 1 and activity on March 9.
    expect(habit('Work').getByText('3 of 10 days')).toBeInTheDocument()
    expect(habit('Activity').getByText('2 of 2 days')).toBeInTheDocument()
    expect(habit('Meditation').getByText('No data yet')).toBeInTheDocument()

    const dots = habit('Work').getByRole('img', { name: '3 of 10 days done' })
    expect(dots.children).toHaveLength(30)
    expect(dots.lastElementChild).toHaveAttribute(
      'title',
      'Mar 4 – Mar 10: 2 of 7 days done',
    )
    expect(dots.children[28]).toHaveAttribute('title', 'Feb 25 – Mar 3: 1 of 7 days done')
    expect(dots.children[27]).toHaveAttribute('data-on', 'false')
  })

  it('works with no data', () => {
    render(new Map())
    expect(screen.getAllByText('No data yet')).toHaveLength(2)
    expect(plans().getByText('No plan written')).toBeInTheDocument()
    expect(plans().getByText('—')).toBeInTheDocument()
  })

  it('shows all time with no data', async () => {
    const { user } = render(new Map())
    await user.click(screen.getByRole('button', { name: 'All time' }))

    expect(screen.getAllByText('No data yet')).toHaveLength(5)
    expect(plans().getByText('No plan written')).toBeInTheDocument()
  })
})
