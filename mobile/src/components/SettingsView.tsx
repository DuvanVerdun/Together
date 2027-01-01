import { COLORS, LANGUAGES, MODES, other, type Mode } from '@client/choices'
import { dictionaries } from '@client/i18n'
import type { PublicUser } from '@shared/day'
import { useState, type ReactNode } from 'react'
import { Image, View } from 'react-native'
import { appIcon, type AppIconSwitch } from '../appIcon'
import { AVATARS } from '../avatars'
import { Badge } from '../cards/Card'
import { Icon, type IconName } from '../Icon'
import { AppIcon, Logo } from '../Logo'
import { usePrefs } from '../prefs'
import { RADIUS, themeFor } from '../theme'
import { Tap, Text } from '../ui'

function Panel({ children }: { children: ReactNode }) {
  const { theme } = usePrefs()
  return (
    <View
      style={{
        padding: 16,
        borderRadius: RADIUS,
        borderWidth: 1,
        borderColor: theme.line,
        backgroundColor: theme.surface,
      }}
    >
      {children}
    </View>
  )
}

interface ChoiceProps<T extends string> {
  icon: IconName
  title: string
  options: readonly T[]
  current: T
  name: (option: T) => string
  /** There are always two options, so picking the other one is a toggle. */
  onToggle: () => void
  /** Drawn above the name. */
  preview?: (option: T) => ReactNode
}

/** One setting as a card, with both options in sight. */
function Choice<T extends string>({
  icon,
  title,
  options,
  current,
  name,
  onToggle,
  preview,
}: ChoiceProps<T>) {
  const { theme } = usePrefs()
  return (
    <Panel>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <Badge icon={icon} done={false} />
        <Text weight={600}>{title}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {options.map((option) => {
          const on = option === current
          return (
            <Tap
              key={option}
              accessibilityRole="button"
              accessibilityLabel={name(option)}
              accessibilityState={{ selected: on }}
              onPress={() => {
                if (!on) onToggle()
              }}
              style={{
                flex: 1,
                minHeight: 48,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                padding: 10,
                borderRadius: 16,
                borderWidth: 2,
                borderColor: on ? theme.accent : 'transparent',
                backgroundColor: theme.sunken,
              }}
            >
              {preview?.(option)}
              <Text weight={500} tone={on ? 'text' : 'muted'}>
                {name(option)}
              </Text>
            </Tap>
          )
        })}
      </View>
    </Panel>
  )
}

/** A tiny screen drawn in that mode. */
function ModePreview({ mode }: { mode: Mode }) {
  const { color } = usePrefs()
  const theme = themeFor(color, mode)
  const line = (width: '46%' | '70%' | '100%', background: string) => (
    <View style={{ width, height: 9, borderRadius: 5, backgroundColor: background }} />
  )
  return (
    <View
      style={{
        alignSelf: 'stretch',
        height: 74,
        padding: 12,
        gap: 7,
        borderRadius: 10,
        backgroundColor: theme.bg,
      }}
    >
      {line('46%', theme.accent)}
      {line('100%', theme.line)}
      {line('70%', theme.line)}
    </View>
  )
}

/** The icon on the phone's home screen. Android keeps the choice. */
function AppIconChoice({ icon }: { icon: AppIconSwitch }) {
  const { t } = usePrefs()
  const [current, setCurrent] = useState(icon.current)
  return (
    <Choice
      icon="star"
      title={t.appIcon}
      options={COLORS}
      current={current}
      name={(option) => t[option]}
      onToggle={() => void icon.use(other(COLORS, current)).then(setCurrent)}
      preview={(option) => <AppIcon size={52} sweep={themeFor(option, 'light').sweep} />}
    />
  )
}

/** The settings screen: mode, color, app icon, language and your account. */
export function SettingsView({ me, onSignOut }: { me: PublicUser; onSignOut: () => void }) {
  const { mode, color, language, theme, t, toggleMode, toggleColor, toggleLanguage } = usePrefs()
  return (
    <View style={{ gap: 12 }}>
      <Choice
        icon={mode === 'dark' ? 'moon' : 'sun'}
        title={t.mode}
        options={MODES}
        current={mode}
        name={(option) => t[option]}
        onToggle={toggleMode}
        preview={(option) => <ModePreview mode={option} />}
      />
      <Choice
        icon="flower"
        title={t.color}
        options={COLORS}
        current={color}
        name={(option) => t[option]}
        onToggle={toggleColor}
        preview={(option) => <Logo size={52} sweep={themeFor(option, mode).sweep} />}
      />
      {appIcon && <AppIconChoice icon={appIcon} />}
      <Choice
        icon="globe"
        title={t.language}
        options={LANGUAGES}
        current={language}
        name={(option) => dictionaries[option].languageName}
        onToggle={toggleLanguage}
      />
      <Panel>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Image source={AVATARS[me.id]} style={{ width: 36, height: 36, borderRadius: 18 }} />
          <Text weight={600} numberOfLines={1} style={{ flex: 1 }}>
            {me.name}
          </Text>
          <Tap
            accessibilityRole="button"
            onPress={onSignOut}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              minHeight: 44,
              paddingHorizontal: 14,
              borderRadius: 14,
              backgroundColor: theme.sunken,
            }}
          >
            <Icon name="signOut" size={18} color={theme.text} />
            <Text weight={500}>{t.signOut}</Text>
          </Tap>
        </View>
      </Panel>
    </View>
  )
}
