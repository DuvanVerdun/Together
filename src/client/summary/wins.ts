import { HABITS, JOURNALS, type Habit } from '../../shared/day'
import {
  milestone,
  records,
  teamRecord,
  totals,
  type Best,
  type Milestone,
} from '../../shared/insights'
import { tallyJournal } from '../../shared/journal'
import { sum } from '../../shared/math'
import type { DaysByDate } from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import type { Language } from '../choices'
import { formatDate } from '../format'
import type { Dictionary } from '../i18n'
import { journalIcon } from './journal'
import type { SummaryIcon, ViewProps } from './period'

const WORK_STEPS = [10, 25, 50, 100, 250, 500, 1000, 2000].map((hours) => hours * 60)
const HABIT_STEPS = [10, 50, 100, 250, 500, 1000, 2500]
const PERFECT_STEPS = [1, 5, 10, 25, 50, 100]
const MEAL_STEPS = [10, 25, 50, 100, 250, 500]
const CALM_STEPS = [30, 60, 180, 600, 1500, 3000]
const PLAN_STEPS = [1, 5, 10, 25, 50, 100]
const TEAM_STEPS = [1, 7, 30, 100, 365]
const ENTRY_STEPS = [10, 50, 100, 250, 500, 1000]

/** A big number with a quiet line under it. */
export interface Tile {
  icon: SummaryIcon
  title: string
  value: string
  detail: string
}

/** The way to the next milestone of one thing you do. */
export interface Track extends Omit<Milestone, 'next'> {
  icon: SummaryIcon
  name: string
  value: string
  /** What comes next, in words. */
  next: string
  steps: readonly number[]
}

export interface PersonalBest {
  name: string
  value: string
  /** When it happened. */
  detail: string | null
}

export interface Wins {
  tiles: Tile[]
  journal: Tile[]
  tracks: Track[]
  bests: PersonalBest[]
  streaks: { habit: Habit; days: number; label: string }[]
}

/** Everything you have earned since the start, ready to show. */
export function winsOf(
  { days, today, period }: ViewProps,
  partner: DaysByDate,
  t: Dictionary,
  language: Language,
): Wins {
  const words = t.insights
  const all = totals(period.history)
  const best = records(period.history)
  const team = teamRecord(days, partner, today)

  const count = (value: number) => value.toLocaleString(language)
  const hours = (minutes: number) => `${count(Math.floor(minutes / 60))}h`
  const date = (iso: string) =>
    formatDate(iso, language, { month: 'short', day: 'numeric', year: 'numeric' })

  const track = (
    icon: SummaryIcon,
    name: string,
    value: number,
    steps: readonly number[],
    format = count,
  ): Track => {
    const { earned, next, progress } = milestone(value, steps)
    return {
      icon,
      name,
      value: format(value),
      steps,
      earned,
      progress,
      next: next === null ? words.allEarned : words.next(format(next)),
    }
  }
  const tracks = [
    track('work', words.hoursWorked, all.workMin, WORK_STEPS, hours),
    track('check', words.habitsDone, all.habits, HABIT_STEPS),
    track('eat', words.healthy, all.healthyMeals, MEAL_STEPS),
    track('meditation', words.calmTime, all.meditationMin, CALM_STEPS, formatDuration),
    track('plan', words.plansKept, all.plansKept, PLAN_STEPS),
    track('flame', words.teamDays, team.days, TEAM_STEPS),
    track('star', words.perfectDays, all.perfectDays, PERFECT_STEPS),
    track(journalIcon('gratitude'), words.gratitudeEntries, all.gratitude, ENTRY_STEPS),
    track(journalIcon('wins'), words.winsLogged, all.wins, ENTRY_STEPS),
  ]

  const dated = (
    name: string,
    found: Best | null,
    format: (value: number) => string,
    when = date,
  ): PersonalBest => ({
    name,
    value: found ? format(found.value) : '—',
    detail: found && when(found.date),
  })

  return {
    tiles: [
      {
        icon: 'work',
        title: words.hoursWorked,
        value: hours(all.workMin),
        detail: words.since(date(period.history[0]!.date)),
      },
      {
        icon: 'check',
        title: words.habitsDone,
        value: count(all.habits),
        detail: words.perfect(all.perfectDays),
      },
      {
        icon: 'flame',
        title: words.teamDays,
        value: count(team.days),
        detail: `${words.longestFlame(team.longest)} · ${words.cheers(all.cheers)}`,
      },
      {
        icon: 'star',
        title: words.earnedMilestones,
        value: count(sum(tracks.map((item) => item.earned))),
        detail: words.outOfAll(sum(tracks.map((item) => item.steps.length))),
      },
    ],
    journal: JOURNALS.map((kind) => {
      const tally = tallyJournal(period.history, kind)
      const first = period.history.find((day) => day[kind].length > 0)
      return {
        icon: journalIcon(kind),
        title: t.entries.names[kind],
        value: count(tally.entries),
        detail:
          first && tally.best
            ? `${words.since(date(first.date))} · ${words.bestDayCount(tally.best.count)}`
            : t.noData,
      }
    }),
    tracks,
    bests: [
      dated(words.bestDay, best.workDay, formatDuration),
      dated(words.bestWeek, best.workWeek, formatDuration, (monday) => words.weekOf(date(monday))),
      dated(words.bestCalm, best.meditation, formatDuration),
      { name: words.bestGood, value: words.dayCount(best.goodDays), detail: null },
      dated(words.mostGratitude, best.gratitudeDay, String),
      dated(words.mostWins, best.winsDay, String),
    ],
    streaks: HABITS.map((habit) => ({
      habit,
      days: best.habits[habit],
      label: `${words.bestHabit(t.habits[habit])}: ${words.dayCount(best.habits[habit])}`,
    })),
  }
}
