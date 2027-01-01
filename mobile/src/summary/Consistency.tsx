import { View } from 'react-native'
import { addDays, lastDays } from '@shared/dates'
import { doneCount } from '@shared/day'
import { habitRates, isGoodDay, previousDays, runs, score, weekdayAverages } from '@shared/insights'
import { dayOn, lastWeeks, TEAM_GOAL } from '@shared/stats'
import { formatDate } from '@web/format'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Meter, Text } from '../ui'
import { Calendar, Columns, Gauge, Hero, Panel, Sub } from './charts'
import { JournalConsistency } from './Journal'
import type { ViewProps } from './period'

const WEEKS = 26
/** A single week says little about your weekdays. */
const PATTERN_WEEKS = 12

/** Whether you keep showing up: the score, the streaks and the patterns. */
export function Consistency({ days, today, period }: ViewProps) {
  const { t, theme, language } = usePrefs()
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
    <View style={{ gap: 12 }}>
      <Panel title={t.insights.habitScore} icon="star">
        <Gauge percent={percent} label={`${t.insights.habitScore}: ${percent}%`} />
        <Sub align="center">
          {t.insights.habitsOf(
            rates.reduce((sum, rate) => sum + rate.done, 0),
            rates.reduce((sum, rate) => sum + rate.total, 0),
          )}
        </Sub>
        {change !== null && (
          <Text size={13} weight={500} tone={change > 0 ? 'accent' : 'muted'} align="center">
            {change > 0
              ? t.insights.pointsUp(change)
              : change < 0
                ? t.insights.pointsDown(-change)
                : t.insights.steady}
          </Text>
        )}
      </Panel>

      <Panel title={t.insights.goodStreak} icon="flame">
        <Hero>{t.insights.dayCount(good.current)}</Hero>
        <Sub>
          {good.current > 0 && good.current >= good.longest
            ? t.insights.atBest
            : t.insights.toBeat(good.longest - good.current + 1)}
        </Sub>
        <Sub tone="muted" small>
          {`${t.insights.longest(good.longest)} · ${t.insights.goodRule(TEAM_GOAL)}`}
        </Sub>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6, paddingTop: 8 }}
        >
          {week.map((day) => {
            const on = isGoodDay(day)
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
        {averages[best] ? (
          <Sub>{t.insights.strongest(weekday(best, 'long'))}</Sub>
        ) : (
          <Sub tone="muted">{t.noData}</Sub>
        )}
        <Columns
          label={t.insights.byWeekday}
          highlight={best}
          columns={averages.map((value, index) => ({
            key: String(index),
            value: value ?? 0,
            tick: weekday(index, 'narrow'),
          }))}
        />
      </Panel>

      <Panel title={t.insights.strength}>
        <View style={{ gap: 10 }}>
          {rates.map(({ habit, done, total }) => {
            const share = total ? Math.round((done / total) * 100) : 0
            return (
              <View key={habit} accessibilityLabel={t.habits[habit]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon name={habit} size={18} color={theme.muted} />
                  <Text style={{ width: 92 }} numberOfLines={1}>
                    {t.habits[habit]}
                  </Text>
                  <Meter share={share / 100} height={14} />
                  <Text weight={700} align="right" style={{ width: 42 }}>
                    {`${share}%`}
                  </Text>
                </View>
                <Text size={11} tone="muted" style={{ marginLeft: 130 }}>
                  {total ? t.daysOf(done, total) : t.noData}
                </Text>
              </View>
            )
          })}
        </View>
      </Panel>

      <Panel
        title={t.insights.everyDay}
        note={
          <Text size={12} tone="muted">
            {t.insights.lastWeeks(WEEKS)}
          </Text>
        }
      >
        <Calendar days={calendar} weeks={Math.ceil(calendar.length / 7)} />
      </Panel>

      <JournalConsistency days={days} today={today} period={period} />
    </View>
  )
}
