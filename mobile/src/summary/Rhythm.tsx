import { formatClock } from '@client/format'
import type { ViewProps } from '@client/summary/period'
import {
  calmRhythm,
  mealRhythm,
  sleepRhythm,
  toColumns,
  weekSpans,
  workRhythm,
} from '@client/summary/rhythm'
import { RESTED_MINUTES, type Bucket } from '@shared/insights'
import { formatDuration, minutesToClock } from '@shared/time'
import type { WorkSession } from '@shared/work'
import { View } from 'react-native'
import { usePrefs } from '../prefs'
import { Text } from '../ui'
import { Columns, Hero, kindColor, Legend, Panel, Sub } from './charts'
import { HourMap } from './HourMap'
import { JournalRhythm } from './Journal'
import { Timeline } from './Timeline'

/** When and how you do things: the shape of your days. */
export function Rhythm({ sessions, ...view }: ViewProps & { sessions: WorkSession[] }) {
  const { t, theme, language } = usePrefs()
  const { stats, allTime } = view.period
  const week = weekSpans(view, sessions)
  const work = workRhythm(view, sessions)
  const sleep = sleepRhythm(view)
  const calm = calmRhythm(view)
  const columns = (all: Bucket[], format: (value: number) => string) =>
    toColumns(all, allTime, language, format)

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
        <Timeline {...week} />
      </Panel>

      <Panel title={t.insights.worked} icon="work">
        <Hero>{formatDuration(work.worked)}</Hero>
        <Sub>{t.insights.perDay(formatDuration(work.perDay))}</Sub>
        {work.change !== null && work.change !== 0 && (
          <Text size={13} weight={500} tone={work.change > 0 ? 'accent' : 'muted'}>
            {work.change > 0
              ? t.insights.timeUp(formatDuration(work.change))
              : t.insights.timeDown(formatDuration(-work.change))}
          </Text>
        )}
        <Columns label={t.insights.worked} columns={columns(work.byDate, formatDuration)} />
      </Panel>

      <Panel title={t.insights.whenWork} icon="today">
        {work.peak === null ? (
          <Sub tone="muted">{t.noData}</Sub>
        ) : (
          <>
            <Sub>{t.insights.peak(formatClock(minutesToClock(work.peak * 60), language))}</Sub>
            <HourMap grid={work.hours} label={t.insights.whenWork} />
          </>
        )}
      </Panel>

      <Panel title={t.insights.nights} icon="sleep">
        {stats.sleep.average === null ? (
          <Sub tone="muted">{t.noData}</Sub>
        ) : (
          <>
            <Hero>{formatDuration(stats.sleep.average)}</Hero>
            <Sub>{t.insights.rested(sleep.rested, stats.sleep.nights)}</Sub>
            <Sub tone="muted" small>
              {t.insights.swing(formatDuration(sleep.bedtimeSwing!))}
            </Sub>
            <Columns
              label={t.insights.nights}
              reference={{ value: RESTED_MINUTES, title: formatDuration(RESTED_MINUTES) }}
              columns={columns(sleep.byDate, (value) => formatDuration(Math.round(value)))}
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
          {mealRhythm(view).map(({ meal, good, bad, skipped, goodPercent }) => {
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
                  {goodPercent === null ? '—' : `${goodPercent}%`}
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
        {calm.activities.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {calm.activities.map(({ name, times }) => (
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
        <Columns label={t.habits.meditation} columns={columns(calm.byDate, formatDuration)} />
      </Panel>

      <JournalRhythm {...view} />
    </View>
  )
}
