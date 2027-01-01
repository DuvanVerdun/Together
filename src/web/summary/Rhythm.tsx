import { formatClock } from '../../client/format'
import type { ViewProps } from '../../client/summary/period'
import {
  calmRhythm,
  mealRhythm,
  sleepRhythm,
  toColumns,
  weekSpans,
  workRhythm,
} from '../../client/summary/rhythm'
import { RESTED_MINUTES, type Bucket } from '../../shared/insights'
import { formatDuration, minutesToClock } from '../../shared/time'
import type { WorkSession } from '../../shared/work'
import { usePrefs } from '../prefs'
import { Columns, Legend, Panel } from './charts'
import { HourMap } from './HourMap'
import { JournalRhythm } from './Journal'
import { Timeline } from './Timeline'

/** When and how you do things: the shape of your days. */
export function Rhythm({ sessions, ...view }: ViewProps & { sessions: WorkSession[] }) {
  const { t, language } = usePrefs()
  const { stats, allTime } = view.period
  const week = weekSpans(view, sessions)
  const work = workRhythm(view, sessions)
  const sleep = sleepRhythm(view)
  const calm = calmRhythm(view)
  const columns = (all: Bucket[], format: (value: number) => string) =>
    toColumns(all, allTime, language, format)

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
        <Timeline {...week} />
      </Panel>

      <Panel title={t.insights.worked} icon="work" className="third">
        <p className="hero-number">{formatDuration(work.worked)}</p>
        <p>{t.insights.perDay(formatDuration(work.perDay))}</p>
        {work.change !== null && work.change !== 0 && (
          <p className="delta" data-up={work.change > 0}>
            {work.change > 0
              ? t.insights.timeUp(formatDuration(work.change))
              : t.insights.timeDown(formatDuration(-work.change))}
          </p>
        )}
        <Columns label={t.insights.worked} columns={columns(work.byDate, formatDuration)} />
      </Panel>

      <Panel title={t.insights.whenWork} icon="today" className="half">
        {work.peak === null ? (
          <p className="muted">{t.noData}</p>
        ) : (
          <>
            <p>{t.insights.peak(formatClock(minutesToClock(work.peak * 60), language))}</p>
            <HourMap grid={work.hours} label={t.insights.whenWork} />
          </>
        )}
      </Panel>

      <Panel title={t.insights.nights} icon="sleep" className="half">
        {stats.sleep.average === null ? (
          <p className="muted">{t.noData}</p>
        ) : (
          <>
            <p className="hero-number">{formatDuration(stats.sleep.average)}</p>
            <p>{t.insights.rested(sleep.rested, stats.sleep.nights)}</p>
            <p className="muted small">{t.insights.swing(formatDuration(sleep.bedtimeSwing!))}</p>
            <Columns
              label={t.insights.nights}
              reference={{ value: RESTED_MINUTES, title: formatDuration(RESTED_MINUTES) }}
              columns={columns(sleep.byDate, (value) => formatDuration(Math.round(value)))}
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
          {mealRhythm(view).map(({ meal, good, bad, skipped, goodPercent }) => {
            const text = `${t.meals[meal]}: ${good} ${t.ratings.good}, ${bad} ${t.ratings.bad}, ${skipped} ${t.ratings.skipped}`
            return (
              <li key={meal}>
                <span>{t.meals[meal]}</span>
                <div className="split" role="img" aria-label={text} title={text}>
                  <i data-kind="good" style={{ flexGrow: good }} />
                  <i data-kind="bad" style={{ flexGrow: bad }} />
                  <i data-kind="skipped" style={{ flexGrow: skipped }} />
                </div>
                <strong>{goodPercent === null ? '—' : `${goodPercent}%`}</strong>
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
        {calm.activities.length > 0 && (
          <ul className="tags">
            {calm.activities.map(({ name, times }) => (
              <li key={name}>
                {name} <strong>×{times}</strong>
              </li>
            ))}
          </ul>
        )}
        <h3>{t.habits.meditation}</h3>
        <Columns label={t.habits.meditation} columns={columns(calm.byDate, formatDuration)} />
      </Panel>

      <JournalRhythm {...view} />
    </div>
  )
}
