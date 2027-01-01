import { formatDate } from '../../client/format'
import {
  journalCalendar,
  journalChange,
  journalIcon,
  journalShares,
  journalStats,
} from '../../client/summary/journal'
import { CALENDAR_WEEKS, DOT_WEEKS, type ViewProps } from '../../client/summary/period'
import { toColumns } from '../../client/summary/rhythm'
import { JOURNALS } from '../../shared/day'
import { entryCount, journalLevel } from '../../shared/journal'
import { lastWeeks } from '../../shared/stats'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Calendar } from './Calendar'
import { Columns, Panel, Shares } from './charts'

/** Overview: one row per list, with a shade for every day and the last thing you wrote. */
export function JournalOverview({ days, today, period }: ViewProps) {
  const { t, language } = usePrefs()
  const dots = period.allTime ? lastWeeks(days, today, DOT_WEEKS) : period.days

  return (
    <section className="card journal-card" aria-label={t.insights.journal}>
      <h2 className="muted">{t.insights.journal}</h2>
      <ul className="habits journal-rows">
        {JOURNALS.map((kind) => {
          const stats = journalStats(period, kind)
          const { latest } = stats
          const name = t.entries.names[kind]
          return (
            <li key={kind} aria-label={name}>
              <span className="badge" data-lit={stats.entries > 0}>
                <Icon name={journalIcon(kind)} />
              </span>
              <div className="habit-text">
                <h2>{name}</h2>
                <p>{stats.entries ? t.entries.count[kind](stats.entries) : t.noData}</p>
                {stats.entries > 0 && <small>{t.daysOf(stats.days, stats.total)}</small>}
              </div>
              <div
                className={period.allTime ? 'dots weeks' : 'dots'}
                role="img"
                aria-label={t.insights.writtenDays(stats.days, stats.total)}
              >
                {dots.map((day) => (
                  <span
                    key={day.date}
                    data-level={journalLevel(entryCount(day, kind))}
                    title={`${formatDate(day.date, language, { month: 'short', day: 'numeric' })} · ${t.entries.count[kind](day[kind].length)}`}
                  />
                ))}
              </div>
              <strong className="entry-total" aria-hidden>
                {stats.entries.toLocaleString(language)}
              </strong>
              {latest && (
                <blockquote className="latest">
                  <small>
                    {t.insights.latest} ·{' '}
                    {formatDate(latest.date, language, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </small>
                  <p>{latest.text}</p>
                </blockquote>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Consistency: how often you wrote, and a calendar of the days you did. */
export function JournalConsistency({ days, today, period }: ViewProps) {
  const { t } = usePrefs()
  return (
    <>
      <Panel title={t.insights.daysYouWrote} icon="journal" className="half">
        <Shares rows={journalShares(period, t)} />
      </Panel>

      <Panel
        title={t.insights.everyDayWrote}
        note={t.insights.lastWeeks(CALENDAR_WEEKS)}
        className="half"
      >
        <Calendar days={journalCalendar({ days, today })} describe={t.entries.wrote} />
      </Panel>
    </>
  )
}

/** Rhythm: how much you wrote each day, one chart for each list. */
export function JournalRhythm(view: ViewProps) {
  const { t, language } = usePrefs()

  return (
    <>
      {JOURNALS.map((kind) => {
        const stats = journalStats(view.period, kind)
        const change = journalChange(view, kind)
        return (
          <Panel key={kind} title={t.entries.names[kind]} icon={journalIcon(kind)} className="half">
            <p className="hero-number">{stats.entries.toLocaleString(language)}</p>
            <p>{stats.total ? t.insights.writtenDays(stats.days, stats.total) : t.noData}</p>
            {change !== null && change !== 0 && (
              <p className="delta" data-up={change > 0}>
                {change > 0 ? t.insights.entriesMore(change) : t.insights.entriesFewer(-change)}
              </p>
            )}
            <Columns
              label={t.entries.names[kind]}
              columns={toColumns(
                stats.byDate,
                view.period.allTime,
                language,
                t.entries.count[kind],
              )}
            />
          </Panel>
        )
      })}
    </>
  )
}
