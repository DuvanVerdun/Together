import { addDays, lastDays } from '../../shared/dates'
import { doneCount } from '../../shared/day'
import {
  habitRates,
  isGoodDay,
  previousDays,
  runs,
  score,
  weekdayAverages,
} from '../../shared/insights'
import { dayOn, lastWeeks, TEAM_GOAL } from '../../shared/stats'
import { formatDate } from '../format'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Calendar, Columns, Gauge, Meter, Panel } from './charts'
import { JournalConsistency } from './Journal'
import type { ViewProps } from './period'

const WEEKS = 26
/** A single week says little about your weekdays. */
const PATTERN_WEEKS = 12

/** Whether you keep showing up: the score, the streaks and the patterns. */
export function Consistency({ days, today, period }: ViewProps) {
  const { t, language } = usePrefs()
  const rates = habitRates(period.days, period.allTime)
  const percent = score(rates)
  const change = period.allTime
    ? null
    : percent - score(habitRates(previousDays(days, today, period.days.length), false))

  const good = runs(period.history.map(isGoodDay))

  const averages = weekdayAverages(
    lastWeeks(days, today, PATTERN_WEEKS).filter((day) => day.date >= period.history[0]!.date),
  )
  const best = averages.indexOf(Math.max(...averages.map((value) => value ?? 0)))
  const weekday = (index: number, width: 'long' | 'narrow') =>
    formatDate(addDays('2026-01-05', index), language, { weekday: width })

  const calendar = lastWeeks(days, today, WEEKS).map((day) => ({
    date: day.date,
    count: doneCount(day),
  }))
  const week = lastDays(today, 7).map((date) => dayOn(days, date))

  return (
    <div className="bento consistency">
      <Panel title={t.insights.habitScore} icon="star" className="third">
        <Gauge percent={percent} label={`${t.insights.habitScore}: ${percent}%`} />
        <p className="center">
          {t.insights.habitsOf(
            rates.reduce((sum, rate) => sum + rate.done, 0),
            rates.reduce((sum, rate) => sum + rate.total, 0),
          )}
        </p>
        {change !== null && (
          <p className="delta center" data-up={change > 0}>
            {change > 0
              ? t.insights.pointsUp(change)
              : change < 0
                ? t.insights.pointsDown(-change)
                : t.insights.steady}
          </p>
        )}
      </Panel>

      <Panel title={t.insights.goodStreak} icon="flame" className="third">
        <p className="hero-number">{t.insights.dayCount(good.current)}</p>
        <p>
          {good.current > 0 && good.current >= good.longest
            ? t.insights.atBest
            : t.insights.toBeat(good.longest - good.current + 1)}
        </p>
        <p className="muted small">
          {t.insights.longest(good.longest)} · {t.insights.goodRule(TEAM_GOAL)}
        </p>
        <div className="week-dots" aria-hidden>
          {week.map((day) => (
            <span key={day.date}>
              <i data-on={isGoodDay(day)}>{isGoodDay(day) && <Icon name="check" size={14} />}</i>
              {formatDate(day.date, language, { weekday: 'narrow' })}
            </span>
          ))}
        </div>
      </Panel>

      <Panel
        title={t.insights.byWeekday}
        icon="today"
        note={t.insights.lastWeeks(PATTERN_WEEKS)}
        className="third"
      >
        {averages[best] ? (
          <p>{t.insights.strongest(weekday(best, 'long'))}</p>
        ) : (
          <p className="muted">{t.noData}</p>
        )}
        <Columns
          label={t.insights.byWeekday}
          highlight={best}
          columns={averages.map((value, index) => ({
            key: String(index),
            value: value ?? 0,
            title: `${weekday(index, 'long')} · ${(value ?? 0).toFixed(1)}`,
            tick: weekday(index, 'narrow'),
          }))}
        />
      </Panel>

      <Panel title={t.insights.strength} className="half">
        <ul className="ranked">
          {rates.map(({ habit, done, total }) => {
            const share = total ? Math.round((done / total) * 100) : 0
            return (
              <li key={habit} aria-label={t.habits[habit]}>
                <Icon name={habit} size={18} />
                <span>{t.habits[habit]}</span>
                <Meter share={share / 100} />
                <strong>{share}%</strong>
                <small>{total ? t.daysOf(done, total) : t.noData}</small>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel title={t.insights.everyDay} note={t.insights.lastWeeks(WEEKS)} className="half">
        <Calendar days={calendar} weeks={Math.ceil(calendar.length / 7)} />
      </Panel>

      <JournalConsistency days={days} today={today} period={period} />
    </div>
  )
}
