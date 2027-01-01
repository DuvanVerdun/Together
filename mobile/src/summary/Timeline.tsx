import { formatClock, formatDate, formatHour } from '@client/format'
import type { Span } from '@shared/insights'
import { MINUTES_PER_DAY, minutesToClock } from '@shared/time'
import { View } from 'react-native'
import { usePrefs } from '../prefs'
import { tint } from '../theme'
import { Text } from '../ui'
import { kindColor } from './charts'

const HOURS = [0, 6, 12, 18, 24]
const LABEL = 52

/** One row per day across its 24 hours, with blocks for sleep and work. */
export function Timeline({ dates, sleep, work }: { dates: string[]; sleep: Span[]; work: Span[] }) {
  const { theme, language, t } = usePrefs()
  const percent = (minutes: number) => `${(minutes / MINUTES_PER_DAY) * 100}%` as const
  const clock = (minutes: number) => formatClock(minutesToClock(minutes), language)
  const kinds = [
    ['sleep', sleep, t.habits.sleep],
    ['work', work, t.habits.work],
  ] as const

  return (
    <View>
      <View style={{ gap: 6 }}>
        {dates.map((date) => (
          <View key={date} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text size={12} tone="muted" numberOfLines={1} style={{ width: LABEL }}>
              {formatDate(date, language, { weekday: 'short', day: 'numeric' })}
            </Text>
            <View
              style={{
                flex: 1,
                height: 26,
                borderRadius: 7,
                overflow: 'hidden',
                backgroundColor: theme.sunken,
              }}
            >
              {[0, 25, 50, 75].map((at) => (
                <View
                  key={at}
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${at}%`,
                    width: 1,
                    backgroundColor: theme.line,
                  }}
                />
              ))}
              {kinds.flatMap(([kind, spans, name]) =>
                spans
                  .filter((span) => span.date === date)
                  .map((span) => (
                    <View
                      key={`${kind}-${span.from}`}
                      accessibilityLabel={`${name} · ${clock(span.from)} – ${clock(span.to)}`}
                      style={{
                        position: 'absolute',
                        top: 2,
                        bottom: 2,
                        left: percent(span.from),
                        width: percent(span.to - span.from),
                        minWidth: 3,
                        borderLeftWidth: 3,
                        borderLeftColor: kindColor(kind, theme),
                        borderRadius: 5,
                        backgroundColor: tint(kindColor(kind, theme), 0.34),
                      }}
                    />
                  )),
              )}
            </View>
          </View>
        ))}
      </View>
      <View style={{ height: 16, marginTop: 4, marginLeft: LABEL }}>
        {HOURS.map((hour, index) => (
          <Text
            key={hour}
            size={11}
            tone="muted"
            style={{
              position: 'absolute',
              left: percent(hour * 60),
              transform: [
                { translateX: index === 0 ? '0%' : index === HOURS.length - 1 ? '-100%' : '-50%' },
              ],
            }}
          >
            {formatHour(hour, language)}
          </Text>
        ))}
      </View>
    </View>
  )
}
