import { forwardRef, type ReactNode } from 'react'
import {
  Pressable,
  Text as NativeText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { Icon, type IconName } from './Icon'
import { usePrefs } from './prefs'
import type { Theme } from './theme'

export type Tone = 'text' | 'muted' | 'accent' | 'error' | 'second' | 'ink'
type Weight = 400 | 500 | 600 | 700

const SANS: Record<Weight, string> = {
  400: 'Figtree_400Regular',
  500: 'Figtree_500Medium',
  600: 'Figtree_600SemiBold',
  700: 'Figtree_700Bold',
}
export const SERIF = 'EBGaramond_400Regular'
export const SERIF_MEDIUM = 'EBGaramond_500Medium'

export function toneColor(theme: Theme, tone: Tone): string {
  return {
    text: theme.text,
    muted: theme.muted,
    accent: theme.accent,
    error: theme.error,
    second: theme.second,
    ink: theme.accentInk,
  }[tone]
}

interface Props extends TextProps {
  size?: number
  weight?: Weight
  tone?: Tone
  /** The serif face used for big titles and numbers. */
  display?: boolean
  align?: TextStyle['textAlign']
}

/** Text in Figtree, or in EB Garamond with `display`. */
export function Text({
  size = 15,
  weight = 400,
  tone = 'text',
  display,
  align,
  style,
  ...rest
}: Props) {
  const { theme } = usePrefs()
  return (
    <NativeText
      {...rest}
      style={[
        {
          fontFamily: display ? (weight >= 500 ? SERIF_MEDIUM : SERIF) : SANS[weight],
          fontSize: size,
          lineHeight: Math.round(size * 1.4),
          color: toneColor(theme, tone),
          textAlign: align,
          includeFontPadding: false,
        },
        style,
      ]}
    />
  )
}

interface TapProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/** A pressable that shrinks a little under the finger. */
export function Tap({ style, disabled, children, ...rest }: TapProps) {
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.97 }] }]}
    >
      {children}
    </Pressable>
  )
}

interface ChipProps {
  /** Highlighted, as a chosen meal or a checked habit. */
  on?: boolean
  /** Looking at your partner: nothing can change. */
  locked?: boolean
  disabled?: boolean
  onPress?: () => void
  label: string
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/** A soft button that fills with the accent color when chosen. */
export function Chip({
  on = false,
  locked = false,
  disabled,
  onPress,
  label,
  style,
  children,
}: ChipProps) {
  const { theme } = usePrefs()
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on, disabled: disabled || locked }}
      disabled={disabled || locked}
      onPress={onPress}
      style={[
        {
          minHeight: 42,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 6,
          paddingHorizontal: 4,
          borderRadius: 14,
          backgroundColor: on ? theme.accent : theme.sunken,
          opacity: disabled ? 0.4 : locked && !on ? 0.55 : 1,
        },
        style,
      ]}
    >
      {children}
    </Tap>
  )
}

interface GhostProps {
  icon: IconName
  label: string
  onPress?: () => void
  disabled?: boolean
  /** Drawn in the accent color. */
  active?: boolean
  /** A circle with a soft background. */
  round?: boolean
  size?: number
}

/** A round-cornered icon button with no background. */
export function GhostIcon({
  icon,
  label,
  onPress,
  disabled,
  active,
  round,
  size = 18,
}: GhostProps) {
  const { theme } = usePrefs()
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: round ? 20 : 12,
        backgroundColor: round ? theme.sunken : undefined,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Icon name={icon} size={size} color={active ? theme.accent : theme.muted} />
    </Tap>
  )
}

interface PrimaryProps {
  label: string
  onPress: () => void
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

/** The one dark pill button. */
export function Primary({ label, onPress, disabled, style }: PrimaryProps) {
  const { theme } = usePrefs()
  return (
    <Tap
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          minHeight: 48,
          paddingHorizontal: 22,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 999,
          backgroundColor: theme.text,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      <Text weight={600} style={{ color: theme.bg }}>
        {label}
      </Text>
    </Tap>
  )
}

interface FieldProps extends TextInputProps {
  /** A paler background, for fields sitting on the plain screen. */
  raised?: boolean
}

/** A text box with the soft sunken look. */
export const Field = forwardRef<TextInputInstance, FieldProps>(function Field(
  { raised, style, ...rest },
  ref,
) {
  const { theme } = usePrefs()
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={theme.muted}
      selectionColor={theme.accent}
      {...rest}
      style={[
        {
          minHeight: 46,
          paddingHorizontal: 14,
          borderRadius: 12,
          backgroundColor: raised ? theme.surface : theme.sunken,
          color: theme.text,
          fontFamily: SANS[400],
          fontSize: 15,
          includeFontPadding: false,
        },
        style,
      ]}
    />
  )
})

/** A thin bar filled to a share between 0 and 1. */
export function Meter({ share, height = 8 }: { share: number; height?: number }) {
  const { theme } = usePrefs()
  return (
    <View
      style={{
        flex: 1,
        height,
        overflow: 'hidden',
        borderRadius: height / 2,
        backgroundColor: theme.line,
      }}
    >
      <View
        style={{
          width: `${Math.min(Math.max(share, 0), 1) * 100}%`,
          height: '100%',
          backgroundColor: theme.accent,
        }}
      />
    </View>
  )
}

/** A hairline between rows. */
export function Rule() {
  const { theme } = usePrefs()
  return <View style={{ height: 1, backgroundColor: theme.line }} />
}
