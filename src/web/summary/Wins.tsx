import { useEffect, useState } from 'react'
import { totalReps } from '../../shared/behavior'
import { HABITS } from '../../shared/day'
import { milestone, records, teamRecord, totals, type Best } from '../../shared/insights'
import type { DaysByDate } from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import { api } from '../api'
import { formatDate } from '../format'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { Meter, Panel } from './charts'
import type { ViewProps } from './period'

const HOURS = [10, 25, 50, 100, 250, 500, 1000, 2000].map((hours) => hours * 60)
const HABIT_STEPS = [10, 50, 100, 250, 500, 1000, 2500]
const PERFECT_STEPS = [1, 5, 10, 25, 50, 100]
const MEAL_STEPS = [10, 25, 50, 100, 250, 500]
const CALM_STEPS = [30, 60, 180, 600, 1500, 3000]
const PLAN_STEPS = [1, 5, 10, 25, 50, 100]
const REP_STEPS = [1, 10, 25, 50, 100, 250]
const TEAM_STEPS = [1, 7, 30, 100, 365]

interface Props extends ViewProps {
  userId: string
  partner: DaysByDate
}

/** Name, value and, for dated bests, when it happened. */
type Row = [name: string, value: string, detail: string | null]

interface Track {
  name: string
  icon: IconName
  value: number
  steps: readonly number[]
  format?: (value: number) => string
}

/** Everything you have earned since the start. */
export function Wins({ days, today, period, userId, partner }: Props) {
  const { t, language } = usePrefs()
  const reps = useReps(userId)
  const all = totals(period.history)
  const bests = records(period.history)
  const team = teamRecord(days, partner, today)
  const count = (value: number) => value.toLocaleString(language)
  const date = (iso: string) =>
    formatDate(iso, language, { month: 'short', day: 'numeric', year: 'numeric' })
  const hours = (minutes: number) => `${count(Math.floor(minutes / 60))}h`

  const tracks: Track[] = [
    { name: t.insights.hoursWorked, icon: 'work', value: all.workMin, steps: HOURS, format: hours },
    { name: t.insights.habitsDone, icon: 'check', value: all.habits, steps: HABIT_STEPS },
    { name: t.insights.healthy, icon: 'eat', value: all.healthyMeals, steps: MEAL_STEPS },
    {
      name: t.insights.calmTime,
      icon: 'meditation',
      value: all.meditationMin,
      steps: CALM_STEPS,
      format: formatDuration,
    },
    { name: t.insights.plansKept, icon: 'plan', value: all.plansKept, steps: PLAN_STEPS },
    { name: t.insights.reps, icon: 'behavior', value: reps, steps: REP_STEPS },
    { name: t.insights.teamDays, icon: 'flame', value: team.days, steps: TEAM_STEPS },
    { name: t.insights.perfectDays, icon: 'star', value: all.perfectDays, steps: PERFECT_STEPS },
  ]
  const progress = tracks.map((track) => ({ ...track, ...milestone(track.value, track.steps) }))
  const earned = progress.reduce((total, track) => total + track.earned, 0)
  const possible = progress.reduce((total, track) => total + track.steps.length, 0)

  const tiles: [IconName, string, string, string][] = [
    ['work', t.insights.hoursWorked, hours(all.workMin), t.insights.since(date(period.history[0]!.date))],
    ['check', t.insights.habitsDone, count(all.habits), t.insights.perfect(all.perfectDays)],
    [
      'flame',
      t.insights.teamDays,
      count(team.days),
      `${t.insights.longestFlame(team.longest)} · ${t.insights.cheers(all.cheers)}`,
    ],
    ['star', t.insights.earnedMilestones, count(earned), t.insights.outOfAll(possible)],
  ]

  const record = (name: string, best: Best | null, detail = date): Row => [
    name,
    best ? formatDuration(best.value) : '—',
    best && detail(best.date),
  ]
  const list: Row[] = [
    record(t.insights.bestDay, bests.workDay),
    record(t.insights.bestWeek, bests.workWeek, (monday) => t.insights.weekOf(date(monday))),
    record(t.insights.bestCalm, bests.meditation),
    [t.insights.bestGood, t.insights.dayCount(bests.goodDays), null],
  ]

  return (
    <div className="bento wins">
      {tiles.map(([icon, title, value, detail]) => (
        <Panel key={title} title={title} icon={icon} className="quarter">
          <p className="hero-number">{value}</p>
          <p className="muted small">{detail}</p>
        </Panel>
      ))}

      <Panel title={t.insights.nextMilestones} className="two-thirds">
        <ul className="milestones">
          {progress.map((track) => {
            const format = track.format ?? count
            return (
              <li key={track.name} aria-label={track.name}>
                <span className="badge" data-earned={track.earned > 0}>
                  <Icon name={track.icon} />
                </span>
                <div>
                  <p>
                    <span>{track.name}</span>
                    <strong>{format(track.value)}</strong>
                  </p>
                  <Meter share={track.progress} />
                  <p className="muted small">
                    <span className="stars" aria-hidden>
                      {track.steps.map((step, index) => (
                        <i key={step} data-on={index < track.earned} />
                      ))}
                    </span>
                    {track.next === null
                      ? t.insights.allEarned
                      : t.insights.next(format(track.next))}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel title={t.insights.bests} icon="crown" className="third">
        <ul className="bests">
          {list.map(([name, value, detail]) => (
            <li key={name}>
              <span>
                {name}
                {detail && <small>{detail}</small>}
              </span>
              <strong>{value}</strong>
            </li>
          ))}
        </ul>
        <h3>{t.insights.bestStreaks}</h3>
        <ul className="habit-bests">
          {HABITS.map((habit) => {
            const days = bests.habits[habit]
            const text = `${t.insights.bestHabit(t.habits[habit])}: ${t.insights.dayCount(days)}`
            return (
              <li key={habit} aria-label={text} title={text}>
                <Icon name={habit} size={18} />
                <strong>{days}</strong>
              </li>
            )
          })}
        </ul>
      </Panel>
    </div>
  )
}

/** Reps logged on the Behavior screen. Zero while loading or offline. */
function useReps(userId: string): number {
  const [reps, setReps] = useState(0)
  useEffect(() => {
    let current = true
    api.behavior(userId).then(
      ({ data }) => {
        if (current) setReps((data ?? []).reduce((total, skill) => total + totalReps(skill), 0))
      },
      () => {},
    )
    return () => {
      current = false
      setReps(0)
    }
  }, [userId])
  return reps
}
