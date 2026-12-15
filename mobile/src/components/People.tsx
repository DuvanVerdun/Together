import { Fragment } from 'react'
import { View, useWindowDimensions } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { doneCount, HABITS, type PublicUser } from '@shared/day'
import {
  dayOn,
  isTeamDay,
  recentHabits,
  TEAM_GOAL,
  teamStreak,
  type DaysByDate,
} from '@shared/stats'
import { formatDuration } from '@shared/time'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'
import { Tap, Text } from '../ui'

const RADIUS = 18
const LENGTH = 2 * Math.PI * RADIUS
/** Below this width the rings give way to the names. */
const NARROW = 360

/** An initial inside a ring that fills as the day's habits get done. A full ring is a star. */
function Ring({ initial, progress }: { initial: string; progress: number }) {
  const { theme } = usePrefs()
  const complete = progress === 1
  return (
    <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={40} height={40} viewBox="0 0 40 40" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={20} cy={20} r={RADIUS} fill={complete ? theme.accent : 'none'} stroke={theme.line} strokeWidth={3} />
        {progress > 0 && (
          <Circle
            cx={20}
            cy={20}
            r={RADIUS}
            fill="none"
            stroke={theme.accent}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={`${progress * LENGTH} ${LENGTH}`}
          />
        )}
      </Svg>
      {complete ? (
        <Icon name="star" color={theme.accentInk} filled />
      ) : (
        <Text size={14} weight={600}>
          {initial}
        </Text>
      )}
    </View>
  )
}

/** Days in a row you both did enough. It lights up once today counts. */
function TeamFlame({ days, today }: { days: [DaysByDate, DaysByDate]; today: string }) {
  const { t, theme } = usePrefs()
  const count = teamStreak(...days, today)
  const lit = isTeamDay(...days, today)
  return (
    <View
      accessible
      accessibilityLabel={`${t.teamStreak(count)}. ${t.teamRule(TEAM_GOAL)}`}
      style={{ alignSelf: 'center', alignItems: 'center', minWidth: 22 }}
    >
      <Icon name="flame" color={lit ? theme.accent : theme.muted} filled={lit} />
      <Text size={13} weight={600} tone={lit ? 'accent' : 'muted'} style={{ lineHeight: 16 }}>
        {count}
      </Text>
    </View>
  )
}

type Person = { user: PublicUser; history: DaysApi }

interface Props {
  people: [Person, Person]
  selected: string
  /** The day the rings show. */
  date: string
  today: string
  onSelect: (userId: string) => void
}

/** Both of you at the top: tap a name to look at that person's screens. */
export function People({ people, selected, date, today, onSelect }: Props) {
  const { t, theme } = usePrefs()
  const { width } = useWindowDimensions()
  const [first, second] = people
  const ready = people.every(({ history }) => history.state === 'ready')
  const scores = people.map(({ history }) => recentHabits(history.days, today))
  return (
    <View accessibilityLabel={t.person} style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
      {people.map(({ user, history }, index) => {
        const day = dayOn(history.days, date)
        const done = doneCount(day)
        const crowned = ready && scores[index]! > scores[1 - index]!
        const picked = user.id === selected
        return (
          <Fragment key={user.id}>
            {index === 1 && (
              <TeamFlame days={[first.history.days, second.history.days]} today={today} />
            )}
            <Tap
              accessibilityRole="button"
              accessibilityState={{ selected: picked }}
              onPress={() => onSelect(user.id)}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 56,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 5,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: picked ? theme.surface : 'transparent',
              }}
            >
              {width >= NARROW && (
                <Ring initial={user.name.charAt(0).toUpperCase()} progress={done / HABITS.length} />
              )}
              <View style={{ flexShrink: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text size={14} weight={600} numberOfLines={1} style={{ flexShrink: 1 }}>
                    {user.name}
                  </Text>
                  {crowned && (
                    <View accessibilityLabel={t.crown} style={{ transform: [{ rotate: '24deg' }] }}>
                      <Icon name="crown" size={16} color={theme.accent} filled />
                    </View>
                  )}
                </View>
                <Text size={12} tone="muted" numberOfLines={1}>
                  {history.state === 'ready'
                    ? `${done}/${HABITS.length} · ${formatDuration(day.workMin)}`
                    : '…'}
                </Text>
              </View>
            </Tap>
          </Fragment>
        )
      })}
    </View>
  )
}
