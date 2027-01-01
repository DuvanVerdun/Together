import { formatDate } from '@client/format'
import { addDays } from '@shared/dates'
import { useState } from 'react'
import { View } from 'react-native'
import { usePrefs } from '../prefs'
import { tint } from '../theme'
import { Text } from '../ui'

const LEVELS = [0.24, 0.43, 0.62, 0.81, 1]

function levelColor(accent: string, line: string, level: number) {
  return level <= 0 ? line : tint(accent, LEVELS[Math.min(level, 5) - 1]!)
}

const SQUARE_GAP = 3
const WEEKDAY_WIDTH = 30

/** One square per day in week columns, darker with more habits (or entries). */
export function Calendar({
  days,
  describe,
}: {
  days: { date: string; count: number }[]
  /** Said after the date. Habits by default. */
  describe?: (count: number) => string
}) {
  const { theme, language, t } = usePrefs()
  const weeks = Math.ceil(days.length / 7)
  const [width, setWidth] = useState(0)
  const size = Math.max(Math.floor((width - WEEKDAY_WIDTH - SQUARE_GAP * (weeks - 1)) / weeks), 0)
  const columns = Array.from({ length: weeks }, (_, week) => days.slice(week * 7, week * 7 + 7))
  const month = (date: string) => formatDate(date, language, { month: 'short' })
  const monday = days[0]!.date

  return (
    <View style={{ gap: 10 }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={{ height: 14 }}>
        {columns.map((column, week) => {
          const first = column[0]!.date
          const starts = week > 0 && month(first) !== month(addDays(first, -7))
          return starts ? (
            <Text
              key={first}
              size={11}
              tone="muted"
              numberOfLines={1}
              style={{
                position: 'absolute',
                top: 0,
                left: WEEKDAY_WIDTH + week * (size + SQUARE_GAP),
              }}
            >
              {month(first)}
            </Text>
          ) : null
        })}
      </View>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ width: WEEKDAY_WIDTH, gap: SQUARE_GAP }}>
          {Array.from({ length: 7 }, (_, weekday) => (
            <View key={weekday} style={{ height: size, justifyContent: 'center' }}>
              {[0, 2, 4].includes(weekday) && (
                <Text size={10} tone="muted" numberOfLines={1} style={{ lineHeight: 12 }}>
                  {formatDate(addDays(monday, weekday), language, { weekday: 'short' })}
                </Text>
              )}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: SQUARE_GAP }}>
          {columns.map((column, week) => (
            <View key={week} style={{ gap: SQUARE_GAP }}>
              {column.map((day) => (
                <View
                  key={day.date}
                  accessibilityLabel={`${formatDate(day.date, language, { month: 'short', day: 'numeric' })} · ${(describe ?? t.insights.habitCount)(day.count)}`}
                  style={{
                    width: size,
                    height: size,
                    borderRadius: 4,
                    backgroundColor: levelColor(theme.accent, theme.line, day.count),
                  }}
                />
              ))}
            </View>
          ))}
        </View>
      </View>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}
      >
        <Text size={11} tone="muted">
          {t.insights.less}
        </Text>
        {[0, 1, 2, 3, 4, 5].map((level) => (
          <View
            key={level}
            style={{
              width: 12,
              height: 12,
              borderRadius: 3,
              backgroundColor: levelColor(theme.accent, theme.line, level),
            }}
          />
        ))}
        <Text size={11} tone="muted">
          {t.insights.more}
        </Text>
      </View>
    </View>
  )
}
