import { formatDate } from '@client/format'
import {
  journalCalendar,
  journalChange,
  journalIcon,
  journalShares,
  journalStats,
} from '@client/summary/journal'
import { CALENDAR_WEEKS, DOT_WEEKS, type ViewProps } from '@client/summary/period'
import { toColumns } from '@client/summary/rhythm'
import { JOURNALS } from '@shared/day'
import { entryCount, journalLevel } from '@shared/journal'
import { lastWeeks } from '@shared/stats'
import { View } from 'react-native'
import { Badge } from '../cards/Card'
import { usePrefs } from '../prefs'
import { RADIUS, tint } from '../theme'
import { Rule, Text } from '../ui'
import { Calendar } from './Calendar'
import { Columns, Hero, Panel, Shares, Sub } from './charts'

/** How much of the accent each shade of a day takes. */
const SHADES = [0.38, 0.68, 1]

/** Overview: one block per list, with a shade for every day and the last thing you wrote. */
export function JournalOverview({ days, today, period }: ViewProps) {
  const { t, theme, language } = usePrefs()
  const dots = period.allTime ? lastWeeks(days, today, DOT_WEEKS) : period.days
  const weeks = Array.from({ length: Math.ceil(dots.length / 7) }, (_, week) =>
    dots.slice(week * 7, week * 7 + 7),
  )

  return (
    <View
      accessibilityLabel={t.insights.journal}
      style={{
        gap: 6,
        padding: 16,
        borderRadius: RADIUS,
        borderWidth: 1,
        borderColor: theme.line,
        backgroundColor: theme.surface,
      }}
    >
      <Text
        size={13}
        weight={600}
        tone="muted"
        style={{ textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}
      >
        {t.insights.journal}
      </Text>
      {JOURNALS.map((kind, index) => {
        const stats = journalStats(period, kind)
        const { latest } = stats
        const name = t.entries.names[kind]
        const dot = (day: (typeof dots)[number], style: object) => {
          const level = journalLevel(entryCount(day, kind))
          return (
            <View
              key={day.date}
              style={[
                {
                  aspectRatio: 1,
                  borderRadius: 99,
                  backgroundColor: level > 0 ? tint(theme.accent, SHADES[level - 1]!) : theme.line,
                },
                style,
              ]}
            />
          )
        }
        return (
          <View key={kind}>
            {index > 0 && <Rule />}
            <View
              accessibilityLabel={name}
              style={{
                gap: 10,
                paddingTop: index === 0 ? 0 : 14,
                paddingBottom: index === 0 ? 14 : 0,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Badge icon={journalIcon(kind)} done={stats.entries > 0} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text weight={600}>{name}</Text>
                  <Text size={13}>
                    {stats.entries ? t.entries.count[kind](stats.entries) : t.noData}
                  </Text>
                  {stats.entries > 0 && (
                    <Text size={12} tone="muted">
                      {t.daysOf(stats.days, stats.total)}
                    </Text>
                  )}
                </View>
                <Text display size={34} style={{ lineHeight: 38 }} accessibilityElementsHidden>
                  {stats.entries.toLocaleString(language)}
                </Text>
              </View>
              <View
                accessibilityLabel={t.insights.writtenDays(stats.days, stats.total)}
                style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 2 }}
              >
                {period.allTime
                  ? weeks.map((week, at) => (
                      <View key={at} style={{ flex: 1, gap: 2 }}>
                        {week.map((day) => dot(day, { width: '100%' }))}
                      </View>
                    ))
                  : dots.map((day) => dot(day, { flex: 1, maxWidth: 20 }))}
              </View>
              {latest && (
                <View
                  style={{
                    paddingLeft: 12,
                    borderLeftWidth: 3,
                    borderLeftColor: tint(theme.accent, 0.45),
                  }}
                >
                  <Text size={12} tone="muted">
                    {`${t.insights.latest} · ${formatDate(latest.date, language, { weekday: 'short', month: 'short', day: 'numeric' })}`}
                  </Text>
                  <Text display size={19} numberOfLines={2} style={{ lineHeight: 26 }}>
                    {latest.text}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )
      })}
    </View>
  )
}

/** Consistency: how often you wrote, and a calendar of the days you did. */
export function JournalConsistency({ days, today, period }: ViewProps) {
  const { t } = usePrefs()
  return (
    <>
      <Panel title={t.insights.daysYouWrote} icon="journal">
        <Shares rows={journalShares(period, t)} />
      </Panel>

      <Panel
        title={t.insights.everyDayWrote}
        note={
          <Text size={12} tone="muted">
            {t.insights.lastWeeks(CALENDAR_WEEKS)}
          </Text>
        }
      >
        <Calendar days={journalCalendar({ days, today })} describe={t.entries.wrote} />
      </Panel>
    </>
  )
}

/** Rhythm: how much you wrote each day, one chart for each list. */
export function JournalRhythm(view: ViewProps) {
  const { t, language } = usePrefs()

  return (
    <>
      {JOURNALS.map((kind) => {
        const stats = journalStats(view.period, kind)
        const change = journalChange(view, kind)
        return (
          <Panel key={kind} title={t.entries.names[kind]} icon={journalIcon(kind)}>
            <Hero>{stats.entries.toLocaleString(language)}</Hero>
            <Sub>{stats.total ? t.insights.writtenDays(stats.days, stats.total) : t.noData}</Sub>
            {change !== null && change !== 0 && (
              <Text size={13} weight={500} tone={change > 0 ? 'accent' : 'muted'}>
                {change > 0 ? t.insights.entriesMore(change) : t.insights.entriesFewer(-change)}
              </Text>
            )}
            <Columns
              label={t.entries.names[kind]}
              columns={toColumns(
                stats.byDate,
                view.period.allTime,
                language,
                t.entries.count[kind],
              )}
            />
          </Panel>
        )
      })}
    </>
  )
}
