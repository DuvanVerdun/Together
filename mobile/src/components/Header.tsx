import type { RefObject } from 'react'
import { View, type HostInstance } from 'react-native'
import { BlurView } from 'expo-blur'
import type { PublicUser } from '@shared/day'
import { isTeamDay, recentHabits, TEAM_GOAL, teamStreak, type DaysByDate } from '@shared/stats'
import { Icon } from '../Icon'
import { Logo } from '../Logo'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'
import { Tap, Text } from '../ui'
import { SettingsMenu } from './Settings'

export const HEADER_HEIGHT = 72
const AVATAR = 40
const OVERLAP = 14

/** Days in a row you both did enough. It lights up once today counts. */
function TeamFlame({ days, today }: { days: [DaysByDate, DaysByDate]; today: string }) {
  const { t, theme } = usePrefs()
  const count = teamStreak(...days, today)
  const lit = isTeamDay(...days, today)
  return (
    <View
      accessible
      accessibilityLabel={`${t.teamStreak(count)}. ${t.teamRule(TEAM_GOAL)}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
    >
      <Icon name="flame" color={lit ? theme.accent : theme.muted} filled={lit} />
      <Text size={15} weight={600} tone={lit ? 'accent' : 'muted'}>
        {count}
      </Text>
    </View>
  )
}

type Person = { user: PublicUser; history: DaysApi }

interface Props {
  blurTarget: RefObject<HostInstance | null>
  top: number
  people: [Person, Person]
  selected: string
  today: string
  onSelect: (userId: string) => void
  onSignOut: () => void
}

/** The logo, your streak together, the two of you overlapped, and the settings. */
export function Header({ blurTarget, top, people, selected, today, onSelect, onSignOut }: Props) {
  const { t, theme } = usePrefs()
  const [first, second] = people
  const ready = people.every(({ history }) => history.state === 'ready')
  const scores = people.map(({ history }) => recentHabits(history.days, today))

  return (
    <BlurView
      blurTarget={blurTarget}
      blurMethod="dimezisBlurView"
      tint={theme.mode === 'dark' ? 'dark' : 'default'}
      intensity={10}
      blurReductionFactor={0.5}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: top + HEADER_HEIGHT,
        paddingTop: top + 8,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <View accessibilityLabel="AccPal" style={{ flex: 1 }}>
        <Logo color={theme.accent} size={30} />
      </View>
      <TeamFlame days={[first.history.days, second.history.days]} today={today} />
      <View accessibilityLabel={t.person} style={{ flexDirection: 'row' }}>
        {people.map(({ user }, index) => {
          const picked = user.id === selected
          const crowned = ready && scores[index]! > scores[1 - index]!
          return (
            <Tap
              key={user.id}
              accessibilityRole="button"
              accessibilityLabel={user.name}
              accessibilityState={{ selected: picked }}
              onPress={() => onSelect(user.id)}
              style={{
                width: AVATAR,
                height: AVATAR,
                marginLeft: index === 0 ? 0 : -OVERLAP,
                zIndex: picked ? 2 : 1,
                borderRadius: AVATAR / 2,
                borderWidth: 2,
                borderColor: '#fff',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: picked ? theme.accent : theme.bg,
              }}
            >
              <Text size={15} weight={600} style={{ color: picked ? theme.accentInk : theme.muted }}>
                {user.name.charAt(0).toUpperCase()}
              </Text>
              {crowned && (
                <View
                  accessibilityLabel={t.crown}
                  pointerEvents="none"
                  style={{ position: 'absolute', top: -15, alignSelf: 'center', zIndex: 3 }}
                >
                  <Icon name="crown" size={18} color={theme.accent} filled />
                </View>
              )}
            </Tap>
          )
        })}
      </View>
      <View style={{ marginRight: -8 }}>
        <SettingsMenu onSignOut={onSignOut} />
      </View>
    </BlurView>
  )
}
