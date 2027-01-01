import { View } from 'react-native'
import { lastDays } from '@shared/dates'
import type { Day } from '@shared/day'
import {
  buckets,
  mealMix,
  peakHour,
  previousDays,
  RESTED_MINUTES,
  sleepPattern,
  sleepSpans,
  topActivities,
  workByHour,
  workSpans,
} from '@shared/insights'
import { formatDuration, sleepMinutes } from '@shared/time'
import type { WorkSession } from '@shared/work'
import { formatClock, formatDate } from '@web/format'
import { usePrefs } from '../prefs'
import { Text } from '../ui'
import {
  Columns,
  HourMap,
  Hero,
  kindColor,
  Legend,
  Panel,
  Sub,
  Timeline,
  type Column,
} from './charts'
import { JournalRhythm } from './Journal'
import type { ViewProps } from './period'

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** When and how you do things: the shape of your days. */
export function Rhythm({ days, today, period, sessions }: ViewProps & { sessions: WorkSession[] }) {
  const { t, theme, language } = usePrefs()
  const { stats, allTime } = period
  const columns = useColumns(period.days.length, allTime)

  const week = lastDays(today, 7)
  const asleep = sleepSpans(period.history.filter((day) => day.date >= week[0]!))

  const worked = sum(period.days.map((day) => day.workMin))
  const change = allTime
    ? null
    : worked - sum(previousDays(days, today, period.days.length).map((day) => day.workMin))
  const hours = workByHour(sessions, stats.dates)
  const peak = peakHour(hours)

  const slept = (day: Day) => (day.sleep ? sleepMinutes(day.sleep.start, day.sleep.end) : 0)
  const nightsIn = buckets(period.days, (day) => (day.sleep ? 1 : 0), allTime)
  const nights = buckets(period.days, slept, allTime).map((bucket, index) => ({
    date: bucket.date,
    value: bucket.value / (nightsIn[index]!.value || 1),
  }))
  const pattern = sleepPattern(period.days)

  const meals = mealMix(period.days)
  const activities = topActivities(period.days, 4)

  return (
    <View style={{ gap: 12 }}>
      <Panel
        title={t.insights.week}
        note={
          <Legend
            items={[
              ['sleep', t.habits.sleep],
              ['work', t.habits.work],
            ]}
          />
        }
      >
        <Timeline dates={week} sleep={asleep} work={workSpans(sessions)} />
      </Panel>

      <Panel title={t.insights.worked} icon="work">
        <Hero>{formatDuration(worked)}</Hero>
        <Sub>{t.insights.perDay(formatDuration(Math.round(worked / period.days.length)))}</Sub>
        {change !== null && change !== 0 && (
          <Text size={13} weight={500} tone={change > 0 ? 'accent' : 'muted'}>
            {change > 0
              ? t.insights.timeUp(formatDuration(change))
              : t.insights.timeDown(formatDuration(-change))}
          </Text>
        )}
        <Columns
          label={t.insights.worked}
          columns={columns(buckets(period.days, (day) => day.workMin, allTime))}
        />
      </Panel>

      <Panel title={t.insights.whenWork} icon="today">
        {peak === null ? (
          <Sub tone="muted">{t.noData}</Sub>
        ) : (
          <>
            <Sub>
              {t.insights.peak(formatClock(`${String(peak).padStart(2, '0')}:00`, language))}
            </Sub>
            <HourMap grid={hours} label={t.insights.whenWork} />
          </>
        )}
      </Panel>

      <Panel title={t.insights.nights} icon="sleep">
        {stats.sleep.average === null ? (
          <Sub tone="muted">{t.noData}</Sub>
        ) : (
          <>
            <Hero>{formatDuration(stats.sleep.average)}</Hero>
            <Sub>{t.insights.rested(pattern.rested, stats.sleep.nights)}</Sub>
            <Sub tone="muted" small>
              {t.insights.swing(formatDuration(pattern.bedtimeSwing!))}
            </Sub>
            <Columns
              label={t.insights.nights}
              reference={{ value: RESTED_MINUTES, title: formatDuration(RESTED_MINUTES) }}
              columns={columns(nights)}
            />
          </>
        )}
      </Panel>

      <Panel
        title={t.insights.mealsTitle}
        icon="eat"
        note={
          <Legend
            items={[
              ['good', t.ratings.good],
              ['bad', t.ratings.bad],
              ['skipped', t.ratings.skipped],
            ]}
          />
        }
      >
        <View style={{ gap: 14, paddingVertical: 4 }}>
          {meals.map(({ meal, good, bad, skipped }) => {
            const logged = good + bad + skipped
            const text = `${t.meals[meal]}: ${good} ${t.ratings.good}, ${bad} ${t.ratings.bad}, ${skipped} ${t.ratings.skipped}`
            return (
              <View key={meal} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ width: 104 }} numberOfLines={1}>
                  {t.meals[meal]}
                </Text>
                <View
                  accessibilityLabel={text}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    gap: 2,
                    height: 18,
                    overflow: 'hidden',
                    borderRadius: 9,
                    backgroundColor: theme.line,
                  }}
                >
                  {(
                    [
                      ['good', good],
                      ['bad', bad],
                      ['skipped', skipped],
                    ] as const
                  ).map(([kind, count]) => (
                    <View
                      key={kind}
                      style={{
                        flexGrow: count,
                        flexBasis: 0,
                        backgroundColor: kindColor(kind, theme),
                      }}
                    />
                  ))}
                </View>
                <Text weight={700} align="right" style={{ width: 42 }}>
                  {logged ? `${Math.round((good / logged) * 100)}%` : '—'}
                </Text>
              </View>
            )
          })}
        </View>
      </Panel>

      <Panel title={t.insights.moveCalm} icon="meditation">
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Hero>{String(stats.activity.days)}</Hero>
            <Sub>{t.insights.activeDays(stats.activity.days)}</Sub>
          </View>
          <View style={{ flex: 1 }}>
            <Hero>{formatDuration(stats.meditation.total)}</Hero>
            <Sub>{t.insights.calmDays(stats.meditation.days)}</Sub>
          </View>
        </View>
        {activities.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {activities.map(({ name, times }) => (
              <View
                key={name}
                style={{
                  flexDirection: 'row',
                  gap: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 3,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: theme.line,
                  backgroundColor: theme.sunken,
                }}
              >
                <Text size={13}>{name}</Text>
                <Text size={13} weight={700}>{`×${times}`}</Text>
              </View>
            ))}
          </View>
        )}
        <Text size={12} weight={500} tone="muted" style={{ marginTop: 6 }}>
          {t.habits.meditation}
        </Text>
        <Columns
          label={t.habits.meditation}
          columns={columns(buckets(period.days, (day) => day.meditationMin, allTime))}
        />
      </Panel>

      <JournalRhythm days={days} today={today} period={period} columns={columns} />
    </View>
  )
}

/**
 * Turns buckets into bars, with a tick every so often so they never crowd. Months from before
 * the first value are left out.
 */
function useColumns(length: number, byMonth: boolean) {
  const { language } = usePrefs()
  return (all: { date: string; value: number }[]): Column[] => {
    const first = byMonth ? all.findIndex((bucket) => bucket.value > 0) : 0
    const values = all.slice(Math.max(first, 0))
    return values.map(({ date, value }, index) => {
      const fromEnd = values.length - 1 - index
      const tick = byMonth
        ? fromEnd % Math.ceil(values.length / 7) === 0 &&
          formatDate(date, language, { month: 'short' })
        : length <= 7
          ? formatDate(date, language, { weekday: 'narrow' })
          : fromEnd % 7 === 0 && formatDate(date, language, { day: 'numeric' })
      return { key: date, value, tick: tick || '' }
    })
  }
}
