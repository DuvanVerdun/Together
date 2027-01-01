import type { Share } from '@client/summary/period'
import type { Column } from '@client/summary/rhythm'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import Svg, { Line, Path } from 'react-native-svg'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { RADIUS, tint, type Theme } from '../theme'
import { Meter, Text, type Tone } from '../ui'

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
export function Tick({ children, width = 48 }: { children: string; width?: number }) {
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

/** How often each thing was done, as a list of bars. */
export function Shares({ rows }: { rows: Share[] }) {
  const { t, theme } = usePrefs()
  return (
    <View style={{ gap: 10 }}>
      {rows.map(({ key, icon, name, done, total, percent }) => (
        <View key={key} accessibilityLabel={name}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name={icon} size={18} color={theme.muted} />
            <Text style={{ width: 92 }} numberOfLines={1}>
              {name}
            </Text>
            <Meter share={percent / 100} height={14} />
            <Text weight={700} align="right" style={{ width: 42 }}>
              {`${percent}%`}
            </Text>
          </View>
          <Text size={11} tone="muted" style={{ marginLeft: 130 }}>
            {total ? t.daysOf(done, total) : t.noData}
          </Text>
        </View>
      ))}
    </View>
  )
}
