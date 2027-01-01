import { View } from 'react-native'
import { HABITS } from '@shared/day'
import { milestone, records, teamRecord, totals, type Best } from '@shared/insights'
import type { DaysByDate } from '@shared/stats'
import { formatDuration } from '@shared/time'
import { formatDate } from '@web/format'
import { Badge } from '../cards/Card'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { Meter, Rule, SERIF_MEDIUM, Text } from '../ui'
import { Hero, Panel, Sub } from './charts'
import { JournalTiles, journalIcon } from './Journal'
import type { ViewProps } from './period'

const HOURS = [10, 25, 50, 100, 250, 500, 1000, 2000].map((hours) => hours * 60)
const HABIT_STEPS = [10, 50, 100, 250, 500, 1000, 2500]
const PERFECT_STEPS = [1, 5, 10, 25, 50, 100]
const MEAL_STEPS = [10, 25, 50, 100, 250, 500]
const CALM_STEPS = [30, 60, 180, 600, 1500, 3000]
const PLAN_STEPS = [1, 5, 10, 25, 50, 100]
const TEAM_STEPS = [1, 7, 30, 100, 365]
const ENTRY_STEPS = [10, 50, 100, 250, 500, 1000]

interface Props extends ViewProps {
  partner: DaysByDate
}

/** Name, value and, for dated bests, when it happened. */
type Row = [name: string, value: string, detail: string | null]

interface Track {
  name: string
  icon: IconName
  value: number
  steps: readonly number[]
  format?: (value: number) => string
}

/** Everything you have earned since the start. */
export function Wins({ days, today, period, partner }: Props) {
  const { t, theme, language } = usePrefs()
  const all = totals(period.history)
  const bests = records(period.history)
  const team = teamRecord(days, partner, today)
  const count = (value: number) => value.toLocaleString(language)
  const date = (iso: string) =>
    formatDate(iso, language, { month: 'short', day: 'numeric', year: 'numeric' })
  const hours = (minutes: number) => `${count(Math.floor(minutes / 60))}h`

  const tracks: Track[] = [
    { name: t.insights.hoursWorked, icon: 'work', value: all.workMin, steps: HOURS, format: hours },
    { name: t.insights.habitsDone, icon: 'check', value: all.habits, steps: HABIT_STEPS },
    { name: t.insights.healthy, icon: 'eat', value: all.healthyMeals, steps: MEAL_STEPS },
    {
      name: t.insights.calmTime,
      icon: 'meditation',
      value: all.meditationMin,
      steps: CALM_STEPS,
      format: formatDuration,
    },
    { name: t.insights.plansKept, icon: 'plan', value: all.plansKept, steps: PLAN_STEPS },
    { name: t.insights.teamDays, icon: 'flame', value: team.days, steps: TEAM_STEPS },
    { name: t.insights.perfectDays, icon: 'star', value: all.perfectDays, steps: PERFECT_STEPS },
    {
      name: t.insights.gratitudeEntries,
      icon: journalIcon('gratitude'),
      value: all.gratitude,
      steps: ENTRY_STEPS,
    },
    { name: t.insights.winsLogged, icon: journalIcon('wins'), value: all.wins, steps: ENTRY_STEPS },
  ]
  const progress = tracks.map((track) => ({ ...track, ...milestone(track.value, track.steps) }))
  const earned = progress.reduce((total, track) => total + track.earned, 0)
  const possible = progress.reduce((total, track) => total + track.steps.length, 0)

  const tiles: [IconName, string, string, string][] = [
    [
      'work',
      t.insights.hoursWorked,
      hours(all.workMin),
      t.insights.since(date(period.history[0]!.date)),
    ],
    ['check', t.insights.habitsDone, count(all.habits), t.insights.perfect(all.perfectDays)],
    [
      'flame',
      t.insights.teamDays,
      count(team.days),
      `${t.insights.longestFlame(team.longest)} · ${t.insights.cheers(all.cheers)}`,
    ],
    ['star', t.insights.earnedMilestones, count(earned), t.insights.outOfAll(possible)],
  ]

  const record = (name: string, best: Best | null, detail = date): Row => [
    name,
    best ? formatDuration(best.value) : '—',
    best && detail(best.date),
  ]
  const countRecord = (name: string, best: Best | null): Row => [
    name,
    best ? String(best.value) : '—',
    best && date(best.date),
  ]
  const list: Row[] = [
    record(t.insights.bestDay, bests.workDay),
    record(t.insights.bestWeek, bests.workWeek, (monday) => t.insights.weekOf(date(monday))),
    record(t.insights.bestCalm, bests.meditation),
    [t.insights.bestGood, t.insights.dayCount(bests.goodDays), null],
    countRecord(t.insights.mostGratitude, bests.gratitudeDay),
    countRecord(t.insights.mostWins, bests.winsDay),
  ]

  return (
    <View style={{ gap: 12 }}>
      {[tiles.slice(0, 2), tiles.slice(2)].map((pair, row) => (
        <View key={row} style={{ flexDirection: 'row', gap: 12 }}>
          {pair.map(([icon, title, value, detail]) => (
            <View key={title} style={{ flex: 1 }}>
              <Panel title={title} icon={icon}>
                <Hero>{value}</Hero>
                <Sub tone="muted" small>
                  {detail}
                </Sub>
              </Panel>
            </View>
          ))}
        </View>
      ))}

      <JournalTiles period={period} />

      <Panel title={t.insights.nextMilestones}>
        <View style={{ gap: 18 }}>
          {progress.map((track) => {
            const format = track.format ?? count
            return (
              <View
                key={track.name}
                accessibilityLabel={track.name}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <Badge icon={track.icon} done={false} earned={track.earned > 0} />
                <View style={{ flex: 1, gap: 5 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <Text>{track.name}</Text>
                    <Text size={17} weight={700}>
                      {format(track.value)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    <Meter share={track.progress} height={6} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ flexDirection: 'row', gap: 5 }}>
                      {track.steps.map((step, index) => (
                        <View
                          key={step}
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 1.5,
                            transform: [{ rotate: '45deg' }],
                            backgroundColor: index < track.earned ? theme.accent : theme.line,
                          }}
                        />
                      ))}
                    </View>
                    <Text size={12} tone="muted" style={{ flex: 1 }}>
                      {track.next === null
                        ? t.insights.allEarned
                        : t.insights.next(format(track.next))}
                    </Text>
                  </View>
                </View>
              </View>
            )
          })}
        </View>
      </Panel>

      <Panel title={t.insights.bests} icon="crown">
        <View>
          {list.map(([name, value, detail], index) => (
            <View key={name}>
              {index > 0 && <Rule />}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingVertical: 6,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text>{name}</Text>
                  {detail ? (
                    <Text size={11} tone="muted">
                      {detail}
                    </Text>
                  ) : null}
                </View>
                <Text display weight={500} size={22}>
                  {value}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <Text size={12} weight={500} tone="muted" style={{ marginTop: 6 }}>
          {t.insights.bestStreaks}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {HABITS.map((habit) => {
            const streak = bests.habits[habit]
            return (
              <View
                key={habit}
                accessibilityLabel={`${t.insights.bestHabit(t.habits[habit])}: ${t.insights.dayCount(streak)}`}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: 2,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: theme.sunken,
                }}
              >
                <Icon name={habit} size={18} color={theme.accent} />
                <Text style={{ fontFamily: SERIF_MEDIUM, lineHeight: 26 }} size={22}>
                  {String(streak)}
                </Text>
              </View>
            )
          })}
        </View>
      </Panel>
    </View>
  )
}
