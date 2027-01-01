import { formatDate } from '../../client/format'
import {
  goodStreak,
  habitCalendar,
  habitScore,
  PATTERN_WEEKS,
  weekdayName,
  weekdayPattern,
} from '../../client/summary/consistency'
import { CALENDAR_WEEKS, type ViewProps } from '../../client/summary/period'
import { TEAM_GOAL } from '../../shared/stats'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Calendar } from './Calendar'
import { Columns, Gauge, Panel, Shares } from './charts'
import { JournalConsistency } from './Journal'

/** Whether you keep showing up: the score, the streaks and the patterns. */
export function Consistency(view: ViewProps) {
  const { t, language } = usePrefs()
  const score = habitScore(view, t)
  const good = goodStreak(view)
  const weekdays = weekdayPattern(view)

  return (
    <div className="bento consistency">
      <Panel title={t.insights.habitScore} icon="star" className="third">
        <Gauge percent={score.percent} label={`${t.insights.habitScore}: ${score.percent}%`} />
        <p className="center">{t.insights.habitsOf(score.done, score.total)}</p>
        {score.change !== null && (
          <p className="delta center" data-up={score.change > 0}>
            {score.change > 0
              ? t.insights.pointsUp(score.change)
              : score.change < 0
                ? t.insights.pointsDown(-score.change)
                : t.insights.steady}
          </p>
        )}
      </Panel>

      <Panel title={t.insights.goodStreak} icon="flame" className="third">
        <p className="hero-number">{t.insights.dayCount(good.current)}</p>
        <p>
          {good.atBest ? t.insights.atBest : t.insights.toBeat(good.longest - good.current + 1)}
        </p>
        <p className="muted small">
          {t.insights.longest(good.longest)} · {t.insights.goodRule(TEAM_GOAL)}
        </p>
        <div className="week-dots" aria-hidden>
          {good.week.map((day) => (
            <span key={day.date}>
              <i data-on={day.good}>{day.good && <Icon name="check" size={14} />}</i>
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
        {weekdays.hasData ? (
          <p>{t.insights.strongest(weekdayName(weekdays.best, language, 'long'))}</p>
        ) : (
          <p className="muted">{t.noData}</p>
        )}
        <Columns
          label={t.insights.byWeekday}
          highlight={weekdays.best}
          columns={weekdays.averages.map((value, index) => ({
            key: String(index),
            value,
            title: `${weekdayName(index, language, 'long')} · ${value.toFixed(1)}`,
            tick: weekdayName(index, language, 'narrow'),
          }))}
        />
      </Panel>

      <Panel title={t.insights.strength} className="half">
        <Shares rows={score.habits} />
      </Panel>

      <Panel
        title={t.insights.everyDay}
        note={t.insights.lastWeeks(CALENDAR_WEEKS)}
        className="half"
      >
        <Calendar days={habitCalendar(view)} />
      </Panel>

      <JournalConsistency {...view} />
    </div>
  )
}
