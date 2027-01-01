import type { ReactNode } from 'react'
import { View } from 'react-native'
import { HABITS, isDone } from '@shared/day'
import { consistency, LONG_RUN_DAYS } from '@shared/insights'
import { TEAM_GOAL, type DaysByDate } from '@shared/stats'
import { formatDate } from '@web/format'
import { usePrefs } from '../prefs'
import { RADIUS, tint } from '../theme'
import { Text } from '../ui'

const DOT = 24

interface Props {
  name: string
  days: DaysByDate
  today: string
}

/** One person's consistency at a glance: good days in a row, this week and the last 30 days. */
export function Summary({ name, days, today }: Props) {
  const { t, theme, language } = usePrefs()
  const { goodDays, week, finished, shares } = consistency(days, today)
  const card = {
    padding: 16,
    borderRadius: RADIUS,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.surface,
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={{ paddingHorizontal: 4 }}>
        <Text display size={44} style={{ lineHeight: 48 }}>
          {t.summary}
        </Text>
        <Text tone="muted">{name}</Text>
      </View>

      <View
        accessibilityLabel={t.insights.goodStreak}
        style={[card, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}
      >
        <Text display size={68} style={{ lineHeight: 76, fontVariant: ['lining-nums'] }}>
          {String(goodDays.current)}
        </Text>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text size={18} weight={600}>
            {t.insights.goodDaysInARow(goodDays.current)}
          </Text>
          <Text size={13} tone="muted">
            {t.insights.longest(goodDays.longest)}
          </Text>
          <Text size={13} tone="muted">
            {t.insights.goodRule(TEAM_GOAL)}
          </Text>
        </View>
      </View>

      <View accessibilityLabel={t.habitsTitle} style={card}>
        <Row
          name={null}
          share={
            <Text size={12} tone="muted" align="right" numberOfLines={1}>
              {t.days(finished || LONG_RUN_DAYS)}
            </Text>
          }
        >
          {week.map(({ date }) => (
            <Text
              key={date}
              size={12}
              weight={date === today ? 700 : 400}
              tone={date === today ? 'text' : 'muted'}
              align="center"
              style={{ flex: 1 }}
            >
              {formatDate(date, language, { weekday: 'narrow' })}
            </Text>
          ))}
        </Row>
        {HABITS.map((habit) => {
          const share = shares[habit]
          const done = week.filter((day) => isDone(day, habit)).length
          return (
            <Row
              key={habit}
              height={68}
              label={t.achievedDays(done, week.length)}
              name={
                <Text weight={600} numberOfLines={1}>
                  {t.habits[habit]}
                </Text>
              }
              share={
                <Text size={17} weight={600} align="right" numberOfLines={1}>
                  {share === null ? '—' : `${share}%`}
                </Text>
              }
            >
              {week.map((day) => {
                const on = isDone(day, habit)
                const pending = !on && day.date === today
                return (
                  <View key={day.date} style={{ flex: 1, alignItems: 'center' }}>
                    <View
                      style={{
                        width: '84%',
                        maxWidth: DOT,
                        aspectRatio: 1,
                        borderRadius: DOT / 2,
                        backgroundColor: on ? theme.accent : pending ? 'transparent' : theme.line,
                        borderWidth: pending ? 2 : 0,
                        borderColor: tint(theme.muted, 0.55),
                      }}
                    />
                  </View>
                )
              })}
            </Row>
          )
        })}
      </View>
    </View>
  )
}

interface RowProps {
  name: ReactNode
  share: ReactNode
  height?: number
  /** Describes the dots. */
  label?: string
  children: ReactNode
}

/** The heads and every habit share these columns, so each day lines up from top to bottom. */
function Row({ name, share, height, label, children }: RowProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: height }}>
      <View style={{ width: 86 }}>{name}</View>
      <View accessibilityLabel={label} style={{ flex: 1, flexDirection: 'row' }}>
        {children}
      </View>
      <View style={{ width: 50 }}>{share}</View>
    </View>
  )
}
