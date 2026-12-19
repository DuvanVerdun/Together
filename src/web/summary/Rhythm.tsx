import { lastDays } from '../../shared/dates'
import type { Day } from '../../shared/day'
import {
  buckets,
  mealMix,
  peakHour,
  previousDays,
  RESTED_MINUTES,
  sleepPattern,
  sleepSpans,
  topActivities,
  workByHour,
  workSpans,
} from '../../shared/insights'
import { formatDuration, sleepMinutes } from '../../shared/time'
import type { WorkSession } from '../../shared/work'
import { formatClock, formatDate } from '../format'
import { usePrefs } from '../prefs'
import { Columns, HourMap, Legend, Panel, Timeline, type Column } from './charts'
import { JournalRhythm } from './Journal'
import type { ViewProps } from './period'

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** When and how you do things: the shape of your days. */
export function Rhythm({ days, today, period, sessions }: ViewProps & { sessions: WorkSession[] }) {
  const { t, language } = usePrefs()
  const { stats, allTime } = period
  const columns = useColumns(period.days.length, allTime)

  const week = lastDays(today, 7)
  const asleep = sleepSpans(period.history.filter((day) => day.date >= week[0]!))

  const worked = sum(period.days.map((day) => day.workMin))
  const change = allTime
    ? null
    : worked - sum(previousDays(days, today, period.days.length).map((day) => day.workMin))
  const hours = workByHour(sessions, stats.dates)
  const peak = peakHour(hours)

  const slept = (day: Day) => (day.sleep ? sleepMinutes(day.sleep.start, day.sleep.end) : 0)
  const nightsIn = buckets(period.days, (day) => (day.sleep ? 1 : 0), allTime)
  const nights = buckets(period.days, slept, allTime).map((bucket, index) => ({
    date: bucket.date,
    value: bucket.value / (nightsIn[index]!.value || 1),
  }))
  const pattern = sleepPattern(period.days)

  const meals = mealMix(period.days)
  const activities = topActivities(period.days, 4)

  return (
    <div className="bento rhythm">
      <Panel
        title={t.insights.week}
        note={
          <Legend
            items={[
              ['sleep', t.habits.sleep],
              ['work', t.habits.work],
            ]}
          />
        }
        className="two-thirds"
      >
        <Timeline
          dates={week}
          sleep={asleep}
          work={workSpans(sessions)}
        />
      </Panel>

      <Panel title={t.insights.worked} icon="work" className="third">
        <p className="hero-number">{formatDuration(worked)}</p>
        <p>{t.insights.perDay(formatDuration(Math.round(worked / period.days.length)))}</p>
        {change !== null && change !== 0 && (
          <p className="delta" data-up={change > 0}>
            {change > 0
              ? t.insights.timeUp(formatDuration(change))
              : t.insights.timeDown(formatDuration(-change))}
          </p>
        )}
        <Columns
          label={t.insights.worked}
          columns={columns(
            buckets(period.days, (day) => day.workMin, allTime),
            formatDuration,
          )}
        />
      </Panel>

      <Panel title={t.insights.whenWork} icon="today" className="half">
        {peak === null ? (
          <p className="muted">{t.noData}</p>
        ) : (
          <>
            <p>{t.insights.peak(formatClock(`${String(peak).padStart(2, '0')}:00`, language))}</p>
            <HourMap grid={hours} label={t.insights.whenWork} />
          </>
        )}
      </Panel>

      <Panel title={t.insights.nights} icon="sleep" className="half">
        {stats.sleep.average === null ? (
          <p className="muted">{t.noData}</p>
        ) : (
          <>
            <p className="hero-number">{formatDuration(stats.sleep.average)}</p>
            <p>{t.insights.rested(pattern.rested, stats.sleep.nights)}</p>
            <p className="muted small">{t.insights.swing(formatDuration(pattern.bedtimeSwing!))}</p>
            <Columns
              label={t.insights.nights}
              reference={{ value: RESTED_MINUTES, title: formatDuration(RESTED_MINUTES) }}
              columns={columns(nights, (value) => formatDuration(Math.round(value)))}
            />
          </>
        )}
      </Panel>

      <Panel
        title={t.insights.mealsTitle}
        icon="eat"
        note={
          <Legend
            items={[
              ['good', t.ratings.good],
              ['bad', t.ratings.bad],
              ['skipped', t.ratings.skipped],
            ]}
          />
        }
        className="half"
      >
        <ul className="meal-mix">
          {meals.map(({ meal, good, bad, skipped }) => {
            const logged = good + bad + skipped
            const text = `${t.meals[meal]}: ${good} ${t.ratings.good}, ${bad} ${t.ratings.bad}, ${skipped} ${t.ratings.skipped}`
            return (
              <li key={meal}>
                <span>{t.meals[meal]}</span>
                <div className="split" role="img" aria-label={text} title={text}>
                  <i data-kind="good" style={{ flexGrow: good }} />
                  <i data-kind="bad" style={{ flexGrow: bad }} />
                  <i data-kind="skipped" style={{ flexGrow: skipped }} />
                </div>
                <strong>{logged ? `${Math.round((good / logged) * 100)}%` : '—'}</strong>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel title={t.insights.moveCalm} icon="meditation" className="half">
        <div className="duo">
          <div>
            <p className="hero-number">{stats.activity.days}</p>
            <p>{t.insights.activeDays(stats.activity.days)}</p>
          </div>
          <div>
            <p className="hero-number">{formatDuration(stats.meditation.total)}</p>
            <p>{t.insights.calmDays(stats.meditation.days)}</p>
          </div>
        </div>
        {activities.length > 0 && (
          <ul className="tags">
            {activities.map(({ name, times }) => (
              <li key={name}>
                {name} <strong>×{times}</strong>
              </li>
            ))}
          </ul>
        )}
        <h3>{t.habits.meditation}</h3>
        <Columns
          label={t.habits.meditation}
          columns={columns(
            buckets(period.days, (day) => day.meditationMin, allTime),
            formatDuration,
          )}
        />
      </Panel>

      <JournalRhythm days={days} today={today} period={period} columns={columns} />
    </div>
  )
}

/**
 * Turns buckets into bars, with a tick every so often so they never crowd. Months from before
 * the first value are left out.
 */
function useColumns(length: number, byMonth: boolean) {
  const { language } = usePrefs()
  return (all: { date: string; value: number }[], format: (value: number) => string): Column[] => {
    const first = byMonth ? all.findIndex((bucket) => bucket.value > 0) : 0
    const values = all.slice(Math.max(first, 0))
    return values.map(({ date, value }, index) => {
      const fromEnd = values.length - 1 - index
      const tick = byMonth
        ? fromEnd % Math.ceil(values.length / 7) === 0 &&
          formatDate(date, language, { month: 'short' })
        : length <= 7
          ? formatDate(date, language, { weekday: 'narrow' })
          : fromEnd % 7 === 0 && formatDate(date, language, { day: 'numeric' })
      const day = formatDate(date, language, {
        month: 'short',
        ...(byMonth ? { year: 'numeric' } : { day: 'numeric' }),
      })
      return { key: date, value, title: `${day} · ${format(value)}`, tick: tick || '' }
    })
  }
}
