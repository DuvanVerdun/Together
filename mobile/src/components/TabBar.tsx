import { SCREENS, type Screen } from '@client/screens'
import { BlurView } from 'expo-blur'
import type { RefObject } from 'react'
import { StyleSheet, View, type HostInstance } from 'react-native'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { tint } from '../theme'
import { Tap } from '../ui'

export const BAR_HEIGHT = 56
const ITEM_WIDTH = 72

interface Props {
  blurTarget: RefObject<HostInstance | null>
  bottom: number
  screen: Screen
  onSelect: (screen: Screen) => void
}

/** The floating bar with the four screens. */
export function TabBar({ blurTarget, bottom, screen, onSelect }: Props) {
  const { t, theme } = usePrefs()
  const dark = theme.mode === 'dark'
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom, alignItems: 'center' }}
    >
      <BlurView
        blurTarget={blurTarget}
        blurMethod="dimezisBlurView"
        tint={dark ? 'dark' : 'default'}
        intensity={5}
        blurReductionFactor={0.5}
        style={{
          flexDirection: 'row',
          height: BAR_HEIGHT,
          padding: 4,
          overflow: 'hidden',
          borderRadius: BAR_HEIGHT / 2,
          borderWidth: 1,
          borderColor: theme.line,
        }}
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: tint(dark ? '#302e32' : theme.bg, 0.35) },
          ]}
        />
        {SCREENS.map((name) => {
          const current = screen === name
          return (
            <Tap
              key={name}
              accessibilityRole="tab"
              accessibilityLabel={t[name]}
              accessibilityState={{ selected: current }}
              onPress={() => onSelect(name)}
              style={{
                width: ITEM_WIDTH,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: BAR_HEIGHT / 2,
                backgroundColor: current ? theme.line : undefined,
              }}
            >
              <Icon name={name} size={24} color={current ? theme.accent : theme.muted} />
            </Tap>
          )
        })}
      </BlurView>
    </View>
  )
}
