import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { Habit, Journal } from '@shared/day'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { RADIUS, tint } from '../theme'
import { Text } from '../ui'

/** The round icon that fills in when a habit is done. */
export function Badge({ icon, done, earned }: { icon: IconName; done: boolean; earned?: boolean }) {
  const { theme } = usePrefs()
  const tinted = theme.mode === 'light' || earned
  const background = done
    ? theme.accent
    : tinted
      ? tint(theme.accent, earned ? 0.18 : 0.14)
      : theme.sunken
  const color = done ? theme.accentInk : tinted ? theme.accent : theme.muted
  return (
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: background,
      }}
    >
      <Icon name={icon} color={color} />
    </View>
  )
}

interface Props {
  habit: Habit | 'plan' | Journal
  done: boolean
  note?: string
  /** Shown at the right of the title. */
  value?: ReactNode
  /** Quiet line at the very bottom edge. */
  hint?: string
  children: ReactNode
}

/** One habit as a card: badge, title and its controls. */
export function Card({ habit, done, note, value, hint, children }: Props) {
  const { t, theme } = usePrefs()
  const journal = habit === 'gratitude' || habit === 'wins'
  const title = habit === 'plan' ? t.plan.title : journal ? t.entries.title[habit] : t.habits[habit]
  const icon: IconName = habit === 'gratitude' ? 'heart' : habit
  return (
    <View
      accessibilityLabel={title}
      style={{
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
          alignItems: 'center',
          gap: 12,
          minHeight: 40,
          marginBottom: 10,
        }}
      >
        <Badge icon={icon} done={done} />
        <Text weight={600} style={{ flex: 1 }} numberOfLines={1}>
          {title}
          {note ? (
            <Text size={13} tone="muted">
              {'  '}
              {note}
            </Text>
          ) : null}
        </Text>
        {value}
      </View>
      <View style={{ gap: 8 }}>{children}</View>
      {hint ? (
        <Text
          size={12}
          tone="muted"
          align="center"
          style={{ position: 'absolute', left: 0, right: 0, bottom: 1, lineHeight: 16 }}
        >
          {hint}
        </Text>
      ) : null}
    </View>
  )
}
