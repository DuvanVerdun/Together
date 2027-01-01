import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import Svg, { Line, Path } from 'react-native-svg'
import { addDays } from '@shared/dates'
import type { Span } from '@shared/insights'
import { MINUTES_PER_DAY } from '@shared/time'
import { formatClock, formatDate } from '@web/format'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { RADIUS, tint, type Theme } from '../theme'
import { Text, type Tone } from '../ui'

/** A card with a small title, as every insight is framed. */
export function Panel({
  title,
  icon,
  note,
  children,
}: {
  title: string
  icon?: IconName
  /** Quiet content at the right of the title. */
  note?: ReactNode
  children: ReactNode
}) {
  const { theme } = usePrefs()
  return (
    <View
      accessibilityLabel={title}
      style={{
        gap: 6,
        padding: 16,
        borderRadius: RADIUS,
        borderWidth: 1,
        borderColor: theme.line,
        backgroundColor: theme.surface,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          marginBottom: 4,
        }}
      >
        {icon && <Icon name={icon} size={18} color={theme.accent} />}
        <Text
          size={13}
          weight={600}
          tone="muted"
          style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}
        >
          {title}
        </Text>
        {note ? <View style={{ marginLeft: 'auto' }}>{note}</View> : null}
      </View>
      {children}
    </View>
  )
}

/** A big serif number. */
export function Hero({ children, align }: { children: string; align?: 'center' }) {
  return (
    <Text display size={46} align={align} style={{ lineHeight: 62, marginVertical: -4 }}>
      {children}
    </Text>
  )
}

/** A short sentence under a number. */
export function Sub({
  children,
  tone = 'text',
  small,
  align,
}: {
  children: string
  tone?: Tone
  small?: boolean
  align?: 'center'
}) {
  return (
    <Text size={small ? 12 : 15} tone={tone} align={align}>
      {children}
    </Text>
  )
}

const ARC = 'M10 62a50 50 0 0 1 100 0'
const ARC_LENGTH = Math.PI * 50

/** A half ring filled up to `percent`. */
export function Gauge({ percent, label }: { percent: number; label: string }) {
  const { theme } = usePrefs()
  return (
    <View accessibilityLabel={label} style={{ width: 220, alignSelf: 'center' }}>
      <Svg
        width={220}
        height={(220 * 68) / 120}
        viewBox="0 0 120 68"
        fill="none"
        strokeWidth={11}
        strokeLinecap="round"
      >
        <Path d={ARC} stroke={theme.line} />
        {percent > 0 && (
          <Path
            d={ARC}
            stroke={theme.accent}
            strokeDasharray={`${(percent / 100) * ARC_LENGTH} ${ARC_LENGTH}`}
          />
        )}
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: -4, alignItems: 'center' }}>
        <Text display size={40} style={{ lineHeight: 46 }}>
          {`${percent}%`}
        </Text>
      </View>
    </View>
  )
}

/** A small label centered on a point, free to spill over its neighbours. */
function Tick({ children, width = 48 }: { children: string; width?: number }) {
  return (
    <Text
      size={11}
      tone="muted"
      align="center"
      style={{ position: 'absolute', width, left: '50%', marginLeft: -width / 2 }}
    >
      {children}
    </Text>
  )
}

export interface Column {
  key: string
  value: number
  tick?: string
}

const PLOT = 72

/** Vertical bars from a shared baseline, with an optional dashed reference line. */
export function Columns({
  columns,
  label,
  reference,
  highlight,
}: {
  columns: Column[]
  label: string
  reference?: { value: number; title: string }
  /** Draws only this bar in color. */
  highlight?: number
}) {
  const { theme } = usePrefs()
  const top = Math.max(reference?.value ?? 0, ...columns.map((column) => column.value), 1)
  return (
    <View accessibilityLabel={label} style={{ gap: 4, marginTop: 6 }}>
      <View
        style={{
          height: PLOT,
          flexDirection: 'row',
          gap: 2,
          borderBottomWidth: 1,
          borderBottomColor: theme.line,
        }}
      >
        {columns.map((column, index) => (
          <View
            key={column.key}
            style={{ flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'flex-end' }}
          >
            <View
              style={{
                width: '100%',
                maxWidth: 24,
                height: `${(column.value / top) * 100}%`,
                borderTopLeftRadius: 4,
                borderTopRightRadius: 4,
                backgroundColor:
                  highlight !== undefined && highlight !== index
                    ? tint(theme.accent, 0.28)
                    : theme.accent,
              }}
            />
          </View>
        ))}
        {reference && (
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: `${(reference.value / top) * 100}%`,
            }}
          >
            <Svg width="100%" height={2}>
              <Line
                x1="0"
                x2="100%"
                y1={1}
                y2={1}
                stroke={theme.muted}
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
            </Svg>
            <Text size={11} tone="muted" style={{ lineHeight: 14, paddingTop: 1 }}>
              {reference.title}
            </Text>
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 2, height: 14 }}>
        {columns.map((column) => (
          <View key={column.key} style={{ flex: 1, minWidth: 0 }}>
            {column.tick ? <Tick>{column.tick}</Tick> : null}
          </View>
        ))}
      </View>
    </View>
  )
}

const LEVELS = [0.24, 0.43, 0.62, 0.81, 1]

function levelColor(accent: string, line: string, level: number) {
  return level <= 0 ? line : tint(accent, LEVELS[Math.min(level, 5) - 1]!)
}

const SQUARE_GAP = 3
const WEEKDAY_WIDTH = 30

/** One square per day in week columns, darker with more habits (or entries). */
export function Calendar({
  days,
  weeks,
  describe,
}: {
  days: { date: string; count: number }[]
  weeks: number
  /** Said after the date. Habits by default. */
  describe?: (count: number) => string
}) {
  const { theme, language, t } = usePrefs()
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

/** The colour each kind of block is drawn in. */
export function kindColor(kind: string, theme: Theme): string {
  if (kind === 'work' || kind === 'good') return theme.accent
  if (kind === 'sleep' || kind === 'bad') return theme.second
  return tint(theme.muted, 0.45)
}

export function Legend({ items }: { items: [kind: string, label: string][] }) {
  const { theme } = usePrefs()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {items.map(([kind, label]) => (
        <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: kindColor(kind, theme),
            }}
          />
          <Text size={12}>{label}</Text>
        </View>
      ))}
    </View>
  )
}

const HOURS = [0, 6, 12, 18, 24]
const LABEL = 52

/** One row per day across its 24 hours, with blocks for sleep and work. */
export function Timeline({ dates, sleep, work }: { dates: string[]; sleep: Span[]; work: Span[] }) {
  const { theme, language, t } = usePrefs()
  const percent = (minutes: number) => `${(minutes / MINUTES_PER_DAY) * 100}%` as const
  const clock = (minutes: number) =>
    formatClock(
      `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`,
      language,
    )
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
            {new Intl.DateTimeFormat(language, { hour: 'numeric', timeZone: 'UTC' }).format(
              new Date(Date.UTC(1970, 0, 1, hour % 24)),
            )}
          </Text>
        ))}
      </View>
    </View>
  )
}

const HEAT = [0.28, 0.52, 0.76, 1]

/** Weekdays by hours, darker where more was worked. */
export function HourMap({ grid, label }: { grid: number[][]; label: string }) {
  const { theme, language } = usePrefs()
  const most = Math.max(...grid.flat(), 1)
  return (
    <View accessibilityLabel={label} style={{ gap: 3, marginTop: 6 }}>
      {grid.map((row, weekday) => (
        <View key={weekday} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text size={11} tone="muted" numberOfLines={1} style={{ width: 32 }}>
            {formatDate(addDays('2026-01-05', weekday), language, { weekday: 'short' })}
          </Text>
          {row.map((minutes, hour) => (
            <View
              key={hour}
              style={{
                flex: 1,
                height: 18,
                borderRadius: 3,
                backgroundColor: minutes
                  ? tint(theme.accent, HEAT[Math.ceil((minutes / most) * 4) - 1]!)
                  : theme.line,
              }}
            />
          ))}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 2, height: 14 }}>
        <View style={{ width: 32 }} />
        {Array.from({ length: 24 }, (_, hour) => (
          <View key={hour} style={{ flex: 1 }}>
            {hour % 6 === 0 ? <Tick width={24}>{String(hour)}</Tick> : null}
          </View>
        ))}
      </View>
    </View>
  )
}
