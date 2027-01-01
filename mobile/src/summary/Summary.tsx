import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { HABITS, isDone, type Habit } from '@shared/day'
import {
  daysSinceFirst,
  lastWeeks,
  streak,
  type DaysByDate,
  type Summary as Stats,
} from '@shared/stats'
import { formatDuration } from '@shared/time'
import type { WorkSession } from '@shared/work'
import type { Dictionary, Language } from '@web/i18n'
import { formatClock } from '@web/format'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { RADIUS } from '../theme'
import { Rule, Tap, Text } from '../ui'
import { Badge } from '../cards/Card'
import { Menu } from '../components/Menu'
import { Consistency } from './Consistency'
import { JournalOverview } from './Journal'
import { periodOf, type Range } from './period'
import { PlansCard } from './PlansCard'
import { Rhythm } from './Rhythm'
import { Wins } from './Wins'

const RANGES: Range[] = [7, 30, 'all']
const VIEWS = ['overview', 'consistency', 'rhythm', 'wins'] as const
/** Week columns for all time, as many as the 30 day view has dots. */
const WEEKS = 30

interface Props {
  days: DaysByDate
  partner: DaysByDate
  sessions: WorkSession[]
  today: string
}

/** The third screen: how it went, seen four ways. */
export function Summary({ days, partner, sessions, today }: Props) {
  const { t, theme } = usePrefs()
  const [view, setView] = useState<(typeof VIEWS)[number]>('overview')
  const [range, setRange] = useState<Range>(7)
  const period = periodOf(days, today, range)
  const shared = { days, today, period }
  /** Wins always count everything. */
  const shown = view === 'wins' ? 'all' : range
  const rangeName = (option: Range) => (option === 'all' ? t.allTime : t.days(option))

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <ScrollView
          horizontal
          accessibilityLabel={t.view}
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1, borderBottomWidth: 1, borderBottomColor: theme.line }}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'space-between',
            gap: 12,
            paddingHorizontal: 4,
          }}
        >
          {VIEWS.map((option) => {
            const on = view === option
            return (
              <Tap
                key={option}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setView(option)}
                style={{
                  minHeight: 40,
                  justifyContent: 'center',
                  borderBottomWidth: 2,
                  borderBottomColor: on ? theme.accent : 'transparent',
                }}
              >
                <Text weight={500} tone={on ? 'text' : 'muted'}>
                  {t.views[option]}
                </Text>
              </Tap>
            )
          })}
        </ScrollView>
        <Menu
          icon="filter"
          label={`${t.range}: ${rangeName(shown)}`}
          round
          active={shown !== 7}
          disabled={view === 'wins'}
        >
          {(close) =>
            RANGES.map((option) => (
              <Tap
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected: range === option }}
                onPress={() => {
                  setRange(option)
                  close()
                }}
                style={{
                  minHeight: 42,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 14,
                }}
              >
                <Text>{rangeName(option)}</Text>
                {range === option && <Icon name="check" size={18} color={theme.accent} />}
              </Tap>
            ))
          }
        </Menu>
      </View>
      {view === 'overview' && (
        <View style={{ gap: 12 }}>
          <PlansCard
            days={period.days}
            tally={period.stats.plans}
            today={today}
            byMonth={period.allTime}
          />
          <HabitList stats={period.stats} days={days} today={today} allTime={period.allTime} />
          <JournalOverview {...shared} />
        </View>
      )}
      {view === 'consistency' && <Consistency {...shared} />}
      {view === 'rhythm' && <Rhythm {...shared} sessions={sessions} />}
      {view === 'wins' && <Wins {...shared} partner={partner} />}
    </View>
  )
}

/** The one number that matters for each habit, plus a quieter second line. */
function describe(
  habit: Habit,
  stats: Stats,
  /** The days this habit is measured against. */
  total: number,
  t: Dictionary,
  language: Language,
): [string, string?] {
  const { work, sleep, eat, activity, meditation } = stats
  switch (habit) {
    case 'work':
      return [total ? t.daysOf(work.days, total) : t.noData]
    case 'sleep':
      if (sleep.average === null || !sleep.bedtime || !sleep.wakeTime) return [t.noData]
      return [
        t.onAverage(formatDuration(sleep.average)),
        `${formatClock(sleep.bedtime, language)} → ${formatClock(sleep.wakeTime, language)}`,
      ]
    case 'eat':
      if (eat.goodPercent === null) return [t.noData]
      return [t.healthyShare(eat.goodPercent), t.junkAndSkipped(eat.bad, eat.skipped)]
    case 'activity':
      return [total ? t.daysOf(activity.days, total) : t.noData]
    case 'meditation':
      if (!total) return [t.noData]
      return [t.inTotal(formatDuration(meditation.total)), t.daysOf(meditation.days, total)]
  }
}

interface HabitListProps {
  stats: Stats
  days: DaysByDate
  today: string
  allTime: boolean
}

function HabitList({ stats, days, today, allTime }: HabitListProps) {
  const { t, theme, language } = usePrefs()
  const dots = allTime ? lastWeeks(days, today, WEEKS) : stats.days
  const weeks = Array.from({ length: Math.ceil(dots.length / 7) }, (_, week) =>
    dots.slice(week * 7, week * 7 + 7),
  )

  return (
    <View
      accessibilityLabel={t.habitsTitle}
      style={{
        padding: 16,
        borderRadius: RADIUS,
        borderWidth: 1,
        borderColor: theme.line,
        backgroundColor: theme.surface,
      }}
    >
      {HABITS.map((habit, index) => {
        const total = allTime ? daysSinceFirst(stats.days, habit) : stats.dates.length
        const [main, detail] = describe(habit, stats, total, t, language)
        const current = streak(days, habit, today)
        const achieved = stats.days.filter((day) => isDone(day, habit)).length
        const dot = (day: (typeof dots)[number], style: object) => (
          <View
            key={day.date}
            style={[
              {
                aspectRatio: 1,
                borderRadius: 99,
                backgroundColor: isDone(day, habit) ? theme.accent : theme.line,
              },
              style,
            ]}
          />
        )
        return (
          <View key={habit}>
            {index > 0 && <Rule />}
            <View
              accessibilityLabel={t.habits[habit]}
              style={{ gap: 10, paddingTop: index === 0 ? 0 : 14, paddingBottom: 14 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Badge icon={habit} done={false} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text weight={600}>{t.habits[habit]}</Text>
                  <Text size={13}>{main}</Text>
                  {detail ? (
                    <Text size={12} tone="muted">
                      {detail}
                    </Text>
                  ) : null}
                </View>
                <View
                  accessibilityLabel={t.streak(current)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    minWidth: 44,
                    justifyContent: 'flex-end',
                  }}
                >
                  <Icon name="flame" size={18} color={current > 0 ? theme.accent : theme.muted} />
                  <Text size={18} weight={600} tone={current > 0 ? 'text' : 'muted'}>
                    {String(current)}
                  </Text>
                </View>
              </View>
              <View
                accessibilityLabel={t.achievedDays(achieved, total)}
                style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 2 }}
              >
                {allTime
                  ? weeks.map((week, at) => (
                      <View key={at} style={{ flex: 1, gap: 2 }}>
                        {week.map((day) => dot(day, { width: '100%' }))}
                      </View>
                    ))
                  : dots.map((day) => dot(day, { flex: 1, maxWidth: 20 }))}
              </View>
            </View>
          </View>
        )
      })}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingTop: 14,
          borderTopWidth: 1,
          borderTopColor: theme.line,
        }}
      >
        <Icon name="star" size={18} color={theme.accent} />
        <Text weight={500}>{t.perfectDays(stats.perfectDays)}</Text>
      </View>
    </View>
  )
}
