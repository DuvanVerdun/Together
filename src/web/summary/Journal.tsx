import { JOURNALS, type Day, type Journal } from '../../shared/day'
import { buckets, previousDays } from '../../shared/insights'
import {
  bothListsDays,
  daysSinceFirstEntry,
  entryCount,
  journalLevel,
  latestEntry,
  tallyJournal,
} from '../../shared/journal'
import { lastWeeks } from '../../shared/stats'
import { formatDate } from '../format'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { Calendar, Columns, Meter, Panel, type Column } from './charts'
import type { ViewProps } from './period'

/** Week columns for all time, as many as the 30 day view has dots. */
const WEEKS = 30
const CALENDAR_WEEKS = 26

export const journalIcon = (kind: Journal): IconName => (kind === 'wins' ? 'wins' : 'heart')

/** Days to measure a list against: the period, or everything since the first entry. */
const measured = (days: Day[], kind: Journal, allTime: boolean) =>
  allTime ? daysSinceFirstEntry(days, kind) : days.length

/** Overview: one row per list, with a shade for every day and the last thing you wrote. */
export function JournalOverview({ days, today, period }: ViewProps) {
  const { t, language } = usePrefs()
  const dots = period.allTime ? lastWeeks(days, today, WEEKS) : period.stats.days

  return (
    <section className="card journal-card" aria-label={t.insights.journal}>
      <h2 className="muted">{t.insights.journal}</h2>
      <ul className="habits journal-rows">
        {JOURNALS.map((kind) => {
          const tally = tallyJournal(period.days, kind)
          const total = measured(period.days, kind, period.allTime)
          const latest = latestEntry(period.days, kind)
          const name = t.entries.names[kind]
          return (
            <li key={kind} aria-label={name}>
              <span className="badge" data-lit={tally.entries > 0}>
                <Icon name={journalIcon(kind)} />
              </span>
              <div className="habit-text">
                <h2>{name}</h2>
                <p>{tally.entries ? t.entries.count[kind](tally.entries) : t.noData}</p>
                {tally.entries > 0 && <small>{t.daysOf(tally.days, total)}</small>}
              </div>
              <div
                className={period.allTime ? 'dots weeks' : 'dots'}
                role="img"
                aria-label={t.insights.writtenDays(tally.days, total)}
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
                {tally.entries.toLocaleString(language)}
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
  const rows: { key: string; icon: IconName; name: string; done: number; total: number }[] = [
    ...JOURNALS.map((kind) => ({
      key: kind,
      icon: journalIcon(kind),
      name: t.entries.names[kind],
      done: tallyJournal(period.days, kind).days,
      total: measured(period.days, kind, period.allTime),
    })),
    {
      key: 'both',
      icon: 'check',
      name: t.insights.bothLists,
      done: bothListsDays(period.days),
      total: Math.max(...JOURNALS.map((kind) => measured(period.days, kind, period.allTime))),
    },
  ]
  const calendar = lastWeeks(days, today, CALENDAR_WEEKS).map((day) => ({
    date: day.date,
    count: Math.min(entryCount(day), 5),
  }))

  return (
    <>
      <Panel title={t.insights.daysYouWrote} icon="journal" className="half">
        <ul className="ranked">
          {rows.map(({ key, icon, name, done, total }) => {
            const share = total ? Math.round((done / total) * 100) : 0
            return (
              <li key={key} aria-label={name}>
                <Icon name={icon} size={18} />
                <span>{name}</span>
                <Meter share={share / 100} />
                <strong>{share}%</strong>
                <small>{total ? t.daysOf(done, total) : t.noData}</small>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel
        title={t.insights.everyDayWrote}
        note={t.insights.lastWeeks(CALENDAR_WEEKS)}
        className="half"
      >
        <Calendar
          days={calendar}
          weeks={Math.ceil(calendar.length / 7)}
          describe={(count) => t.entries.wrote(count)}
        />
      </Panel>
    </>
  )
}

/** Rhythm: how much you wrote each day, one chart for each list. */
export function JournalRhythm({
  days,
  today,
  period,
  columns,
}: ViewProps & {
  columns: (all: { date: string; value: number }[], format: (value: number) => string) => Column[]
}) {
  const { t } = usePrefs()

  return (
    <>
      {JOURNALS.map((kind) => {
        const tally = tallyJournal(period.days, kind)
        const total = measured(period.days, kind, period.allTime)
        const before = period.allTime
          ? null
          : tally.entries -
            tallyJournal(previousDays(days, today, period.days.length), kind).entries
        return (
          <Panel key={kind} title={t.entries.names[kind]} icon={journalIcon(kind)} className="half">
            <p className="hero-number">{tally.entries.toLocaleString()}</p>
            <p>{total ? t.insights.writtenDays(tally.days, total) : t.noData}</p>
            {before !== null && before !== 0 && (
              <p className="delta" data-up={before > 0}>
                {before > 0 ? t.insights.entriesMore(before) : t.insights.entriesFewer(-before)}
              </p>
            )}
            <Columns
              label={t.entries.names[kind]}
              columns={columns(
                buckets(period.days, (day) => day[kind].length, period.allTime),
                t.entries.count[kind],
              )}
            />
          </Panel>
        )
      })}
    </>
  )
}

/** Wins: your totals so far, and your busiest day in each list. */
export function JournalTiles({ period }: Pick<ViewProps, 'period'>) {
  const { t, language } = usePrefs()
  const date = (iso: string) =>
    formatDate(iso, language, { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <>
      {JOURNALS.map((kind) => {
        const tally = tallyJournal(period.history, kind)
        const first = period.history.find((day) => day[kind].length > 0)
        return (
          <Panel key={kind} title={t.entries.names[kind]} icon={journalIcon(kind)} className="half">
            <p className="hero-number">{tally.entries.toLocaleString(language)}</p>
            <p className="muted small">
              {first && tally.best
                ? `${t.insights.since(date(first.date))} · ${t.insights.bestDayCount(tally.best.count)}`
                : t.noData}
            </p>
          </Panel>
        )
      })}
    </>
  )
}
