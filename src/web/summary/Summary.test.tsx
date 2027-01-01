import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { emptyDay, type Day } from '../../shared/day'
import { indexDays } from '../../shared/stats'
import { renderUI } from '../test/render'
import { Summary } from './Summary'

const good = { workMin: 60, activity: true, meditationMin: 5 }
const days = indexDays<Day>([
  { ...emptyDay('2026-03-07'), ...good },
  { ...emptyDay('2026-03-08'), ...good },
  { ...emptyDay('2026-03-09'), workMin: 120 },
  { ...emptyDay('2026-03-10'), activity: true },
])

const render = (history = days) =>
  renderUI(<Summary name="Rulitos" days={history} today="2026-03-10" />)

const habit = (name: string) => within(screen.getByRole('listitem', { name }))
const dots = (name: string) => [...habit(name).getByRole('img').children] as HTMLElement[]

describe('Summary', () => {
  it('says whose it is and how many good days there are in a row', () => {
    render(indexDays<Day>([...days.values()].filter(({ date }) => date < '2026-03-09')))
    expect(screen.getByText('Rulitos')).toBeInTheDocument()

    const run = within(screen.getByRole('region', { name: 'Good day streak' }))
    expect(run.getByText('0')).toBeInTheDocument()
    expect(run.getByText('good days in a row')).toBeInTheDocument()
    expect(run.getByText('Longest: 2 days')).toBeInTheDocument()
  })

  it('gives each habit a dot per day and its share of the finished days', () => {
    render()
    expect(habit('Work').getByRole('img', { name: '3 of 7 days done' })).toBeInTheDocument()
    expect(habit('Work').getByText('100%')).toBeInTheDocument()
    expect(habit('Activity').getByText('67%')).toBeInTheDocument()
    expect(habit('Sleep').getByText('0%')).toBeInTheDocument()
    expect(screen.getByText('3 days')).toBeInTheDocument()
  })

  it('tells a pending today apart from a missed day', () => {
    render()
    expect(dots('Work')).toHaveLength(7)
    expect(dots('Work').at(-1)).toHaveAttribute('data-today', 'true')
    expect(dots('Work').at(-1)).toHaveAttribute('data-on', 'false')
    expect(dots('Activity').at(-2)).toHaveAttribute('data-today', 'false')
    expect(dots('Activity').at(-1)).toHaveAttribute('data-on', 'true')
  })

  it('works with no data', () => {
    render(new Map())
    expect(screen.getAllByText('—')).toHaveLength(5)
    expect(screen.getByText('Longest: 0 days')).toBeInTheDocument()
  })
})
