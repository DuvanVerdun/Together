import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { emptyDay, type Day } from '../../shared/day'
import { indexDays } from '../../shared/stats'
import { renderUI } from '../test/render'
import { Summary } from './Summary'

const days = indexDays<Day>([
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

const session = { endedAt: '2026-03-10T15:30:00.000Z', seconds: 90 * 60 }

const render = (history = days, partner: typeof days = new Map()) =>
  renderUI(
    <Summary
      days={history}
      partner={partner}
      sessions={history.size ? [session] : []}
      today="2026-03-10"
    />,
  )

/** Renders and opens one of the tabs. */
async function open(view: string, history = days, partner: typeof days = new Map()) {
  const rendered = render(history, partner)
  await rendered.user.click(screen.getByRole('button', { name: view }))
  return rendered
}

/** Opens the period menu and picks an option. */
async function pick(user: ReturnType<typeof render>['user'], period: string) {
  await user.click(screen.getByRole('button', { name: /^Period/ }))
  await user.click(screen.getByRole('button', { name: period }))
}

const panel = (name: string) => within(screen.getByRole('region', { name }))

const plans = () => within(screen.getByRole('region', { name: 'Plans done' }))
const journal = () => within(screen.getByRole('region', { name: 'Journal' }))
const planRows = () => plans().getAllByRole('listitem')
const habit = (name: string) => within(screen.getByRole('listitem', { name }))

describe('Summary', () => {
  it('shows how many plans were done, without judging today yet', () => {
    render()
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
    await pick(user, '30 days')
    expect(plans().getByText('2 of 3')).toBeInTheDocument()
    expect(planRows()).toHaveLength(4)
    expect(habit('Activity').getByText('2 of 30 days')).toBeInTheDocument()
  })

  it('closes the period menu with Escape or a press outside', async () => {
    const { user } = render()
    const button = screen.getByRole('button', { name: 'Period: 7 days' })

    await user.click(button)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'All time' })).not.toBeInTheDocument()

    await user.click(button)
    await user.click(screen.getByText('0 perfect days'))
    expect(screen.queryByRole('button', { name: 'All time' })).not.toBeInTheDocument()
  })

  it('shows all time with a row per month of plans', async () => {
    const { user } = render()
    await pick(user, 'All time')

    expect(plans().getByText('2 of 3', { selector: '.hero-number' })).toBeInTheDocument()
    const [march, ...others] = planRows()
    expect(others).toHaveLength(0)
    expect(march).toHaveTextContent('March 20262 of 3')
  })

  it('shows all time as 30 weeks of single days, each habit counted since it began', async () => {
    const { user } = render()
    await pick(user, 'All time')

    expect(habit('Work').getByText('3 of 10 days')).toBeInTheDocument()
    expect(habit('Activity').getByText('2 of 2 days')).toBeInTheDocument()
    expect(habit('Meditation').getByText('No data yet')).toBeInTheDocument()

    const dots = habit('Work').getByRole('img', { name: '3 of 10 days done' })
    expect(dots.children).toHaveLength(29 * 7 + 2)
    const done = [...dots.querySelectorAll('[data-on="true"]')].map((dot) =>
      dot.getAttribute('title'),
    )
    expect(done).toEqual(['Mar 1', 'Mar 9', 'Mar 10'])
  })

  it('works with no data', () => {
    render(new Map())
    expect(screen.getAllByText('No data yet')).toHaveLength(4)
    expect(journal().getAllByText('No data yet')).toHaveLength(2)
    expect(plans().getByText('No plan written')).toBeInTheDocument()
    expect(plans().getByText('—')).toBeInTheDocument()
  })

  it('shows all time with no data', async () => {
    const { user } = render(new Map())
    await pick(user, 'All time')

    expect(screen.getAllByText('No data yet')).toHaveLength(7)
    expect(plans().getByText('No plan written')).toBeInTheDocument()
  })
})

describe('Consistency', () => {
  it('scores the period and compares it with the one before', async () => {
    await open('Consistency')

    expect(panel('Habit score').getByRole('img', { name: 'Habit score: 17%' })).toBeInTheDocument()
    expect(panel('Habit score').getByText('6 of 35 habits')).toBeInTheDocument()
    expect(panel('Habit score').getByText('↑ 14 points over the period before')).toBeInTheDocument()
  })

  it('follows the period', async () => {
    const { user } = await open('Consistency')
    await pick(user, 'All time')

    expect(panel('Habit score').queryByText(/period before/)).not.toBeInTheDocument()
    expect(panel('Habit strength').getByText('3 of 10 days')).toBeInTheDocument()
  })

  it('counts the run of good days and ranks the habits', async () => {
    await open('Consistency')

    expect(panel('Good day streak').getByText('1 day')).toBeInTheDocument()
    expect(panel('By weekday').getByText('Monday is your strongest')).toBeInTheDocument()
    const [first] = panel('Habit strength').getAllByRole('listitem')
    expect(first).toHaveAccessibleName('Work')
  })

  it('works with no data', async () => {
    await open('Consistency', new Map())

    expect(panel('Habit score').getByText('0 of 35 habits')).toBeInTheDocument()
    expect(panel('By weekday').getByText('No data yet')).toBeInTheDocument()
  })
})

describe('Rhythm', () => {
  it('draws sleep and work over the hours of each day', async () => {
    await open('Rhythm')
    const week = panel('Your week, hour by hour')

    expect(week.getByRole('img', { name: 'Work · 11:00 AM – 12:30 PM' })).toBeInTheDocument()
    expect(week.getByRole('img', { name: 'Sleep · 11:00 PM – 12:00 AM' })).toBeInTheDocument()
    expect(week.getByRole('img', { name: 'Sleep · 12:00 AM – 7:00 AM' })).toBeInTheDocument()
  })

  it('adds up the work, the nights and the meals', async () => {
    await open('Rhythm')

    expect(panel('Time worked').getByText('3h 30m')).toBeInTheDocument()
    expect(panel('When you work').getByText('You work most around 11:00 AM')).toBeInTheDocument()
    expect(panel('Sleep').getByText('1 of 1 nights had 7h or more')).toBeInTheDocument()
    expect(
      panel('Meals').getByRole('img', { name: 'Dinner: 0 Healthy, 1 Junk, 0 Skipped' }),
    ).toBeInTheDocument()
  })

  it('says when there is nothing to draw', async () => {
    await open('Rhythm', new Map())

    expect(panel('When you work').getByText('No data yet')).toBeInTheDocument()
    expect(panel('Sleep').getByText('No data yet')).toBeInTheDocument()
  })
})

describe('Wins', () => {
  it('adds up everything since the start, whatever the period is', async () => {
    await open('Wins')

    expect(panel('Hours worked').getByText('8h')).toBeInTheDocument()
    expect(panel('Habits done').getByText('7')).toBeInTheDocument()
    expect(panel('Personal bests').getAllByText('5h')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Period: All time' })).toBeDisabled()
  })

  it('shows how far each next milestone is', async () => {
    await open('Wins')
    const habits = panel('Next milestones').getByRole('listitem', { name: 'Habits done' })

    expect(habits).toHaveTextContent('Next: 10')
  })

  it('counts the days you both did enough', async () => {
    await open('Wins', days, days)

    expect(panel('Days together').getByText('1', { selector: '.hero-number' })).toBeInTheDocument()
  })
})

describe('Journal in the summary', () => {
  const written = indexDays<Day>([
    ...[...days.values()].map((day) =>
      day.date === '2026-03-10'
        ? { ...day, gratitude: ['Coffee', 'Sunshine', 'My family'], wins: ['Shipped the fix'] }
        : day.date === '2026-03-08'
          ? { ...day, gratitude: ['A long walk'] }
          : day,
    ),
    { ...emptyDay('2026-03-05'), wins: ['Ran 5k', 'Called the bank'] },
  ])

  it('shows each list on the overview, with the last thing written', () => {
    render(written)

    const gratitude = within(journal().getByRole('listitem', { name: 'Gratitude' }))
    expect(gratitude.getByText('4 things')).toBeInTheDocument()
    expect(gratitude.getByText('2 of 7 days')).toBeInTheDocument()
    expect(gratitude.getByText('My family')).toBeInTheDocument()

    const wins = within(journal().getByRole('listitem', { name: 'Daily Wins' }))
    expect(wins.getByText('3 wins')).toBeInTheDocument()
    expect(wins.getByRole('img', { name: '2 of 7 days written' })).toBeInTheDocument()
    expect(wins.getByText('Shipped the fix')).toBeInTheDocument()
  })

  it('does not count writing as a habit or a perfect day', () => {
    render(written)
    expect(habit('Work').getByText('2 of 7 days')).toBeInTheDocument()
    expect(screen.getByText('0 perfect days')).toBeInTheDocument()
  })

  it('counts the days written in each list on the consistency tab', async () => {
    await open('Consistency', written)

    const ranked = panel('Days you wrote').getAllByRole('listitem')
    expect(ranked.map((row) => row.getAttribute('aria-label'))).toEqual(
      expect.arrayContaining(['Gratitude', 'Daily Wins']),
    )
    expect(panel('Days you wrote').getAllByText('2 of 7 days')).toHaveLength(2)
  })

  it('shows how much was written on the rhythm tab', async () => {
    await open('Rhythm', written)
    expect(panel('Gratitude').getByText('4')).toBeInTheDocument()
    expect(panel('Daily Wins').getByText('3')).toBeInTheDocument()
  })

  it('totals everything since the start on the wins tab', async () => {
    await open('Wins', written)
    expect(panel('Gratitude').getByText('4')).toBeInTheDocument()
    expect(panel('Daily Wins').getByText(/Best day: 2/)).toBeInTheDocument()
  })

  it('works with nothing written', async () => {
    render(days)
    expect(journal().getAllByText('No data yet')).toHaveLength(2)
    expect(journal().queryByRole('blockquote')).not.toBeInTheDocument()
  })
})
