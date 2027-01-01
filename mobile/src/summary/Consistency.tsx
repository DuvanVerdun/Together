import { formatDate } from '@client/format'
import {
  goodStreak,
  habitCalendar,
  habitScore,
  PATTERN_WEEKS,
  weekdayName,
  weekdayPattern,
} from '@client/summary/consistency'
import { CALENDAR_WEEKS, type ViewProps } from '@client/summary/period'
import { TEAM_GOAL } from '@shared/stats'
import { View } from 'react-native'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Text } from '../ui'
import { Calendar } from './Calendar'
import { Columns, Gauge, Hero, Panel, Shares, Sub } from './charts'
import { JournalConsistency } from './Journal'

/** Whether you keep showing up: the score, the streaks and the patterns. */
export function Consistency(view: ViewProps) {
  const { t, theme, language } = usePrefs()
  const score = habitScore(view, t)
  const good = goodStreak(view)
  const weekdays = weekdayPattern(view)

  return (
    <View style={{ gap: 12 }}>
      <Panel title={t.insights.habitScore} icon="star">
        <Gauge percent={score.percent} label={`${t.insights.habitScore}: ${score.percent}%`} />
        <Sub align="center">{t.insights.habitsOf(score.done, score.total)}</Sub>
        {score.change !== null && (
          <Text size={13} weight={500} tone={score.change > 0 ? 'accent' : 'muted'} align="center">
            {score.change > 0
              ? t.insights.pointsUp(score.change)
              : score.change < 0
                ? t.insights.pointsDown(-score.change)
                : t.insights.steady}
          </Text>
        )}
      </Panel>

      <Panel title={t.insights.goodStreak} icon="flame">
        <Hero>{t.insights.dayCount(good.current)}</Hero>
        <Sub>
          {good.atBest ? t.insights.atBest : t.insights.toBeat(good.longest - good.current + 1)}
        </Sub>
        <Sub tone="muted" small>
          {`${t.insights.longest(good.longest)} · ${t.insights.goodRule(TEAM_GOAL)}`}
        </Sub>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6, paddingTop: 8 }}
        >
          {good.week.map((day) => {
            const on = day.good
            return (
              <View key={day.date} style={{ flex: 1, maxWidth: 34, alignItems: 'center', gap: 4 }}>
                <View
                  style={{
                    width: '100%',
                    aspectRatio: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 99,
                    backgroundColor: on ? theme.accent : theme.line,
                  }}
                >
                  {on && <Icon name="check" size={14} color={theme.accentInk} />}
                </View>
                <Text size={11} tone="muted">
                  {formatDate(day.date, language, { weekday: 'narrow' })}
                </Text>
              </View>
            )
          })}
        </View>
      </Panel>

      <Panel
        title={t.insights.byWeekday}
        icon="today"
        note={
          <Text size={12} tone="muted">
            {t.insights.lastWeeks(PATTERN_WEEKS)}
          </Text>
        }
      >
        {weekdays.hasData ? (
          <Sub>{t.insights.strongest(weekdayName(weekdays.best, language, 'long'))}</Sub>
        ) : (
          <Sub tone="muted">{t.noData}</Sub>
        )}
        <Columns
          label={t.insights.byWeekday}
          highlight={weekdays.best}
          columns={weekdays.averages.map((value, index) => ({
            key: String(index),
            value,
            title: weekdayName(index, language, 'long'),
            tick: weekdayName(index, language, 'narrow'),
          }))}
        />
      </Panel>

      <Panel title={t.insights.strength}>
        <Shares rows={score.habits} />
      </Panel>

      <Panel
        title={t.insights.everyDay}
        note={
          <Text size={12} tone="muted">
            {t.insights.lastWeeks(CALENDAR_WEEKS)}
          </Text>
        }
      >
        <Calendar days={habitCalendar(view)} />
      </Panel>

      <JournalConsistency {...view} />
    </View>
  )
}
