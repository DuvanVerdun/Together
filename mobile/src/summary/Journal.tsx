import { View } from 'react-native'
import { JOURNALS, type Day, type Journal } from '@shared/day'
import { buckets, previousDays } from '@shared/insights'
import {
  bothListsDays,
  daysSinceFirstEntry,
  entryCount,
  journalLevel,
  latestEntry,
  tallyJournal,
} from '@shared/journal'
import { lastWeeks } from '@shared/stats'
import { formatDate } from '@web/format'
import { Badge } from '../cards/Card'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { RADIUS, tint } from '../theme'
import { Meter, Rule, Text } from '../ui'
import { Calendar, Columns, Hero, Panel, Sub, type Column } from './charts'
import type { ViewProps } from './period'

/** Week columns for all time, as many as the 30 day view has dots. */
const WEEKS = 30
const CALENDAR_WEEKS = 26
/** How much of the accent each shade of a day takes. */
const SHADES = [0.38, 0.68, 1]

export const journalIcon = (kind: Journal): IconName => (kind === 'wins' ? 'wins' : 'heart')

/** Days to measure a list against: the period, or everything since the first entry. */
const measured = (days: Day[], kind: Journal, allTime: boolean) =>
  allTime ? daysSinceFirstEntry(days, kind) : days.length

/** Overview: one block per list, with a shade for every day and the last thing you wrote. */
export function JournalOverview({ days, today, period }: ViewProps) {
  const { t, theme, language } = usePrefs()
  const dots = period.allTime ? lastWeeks(days, today, WEEKS) : period.stats.days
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
        const tally = tallyJournal(period.days, kind)
        const total = measured(period.days, kind, period.allTime)
        const latest = latestEntry(period.days, kind)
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
                <Badge icon={journalIcon(kind)} done={tally.entries > 0} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text weight={600}>{name}</Text>
                  <Text size={13}>
                    {tally.entries ? t.entries.count[kind](tally.entries) : t.noData}
                  </Text>
                  {tally.entries > 0 && (
                    <Text size={12} tone="muted">
                      {t.daysOf(tally.days, total)}
                    </Text>
                  )}
                </View>
                <Text display size={34} style={{ lineHeight: 38 }} accessibilityElementsHidden>
                  {tally.entries.toLocaleString(language)}
                </Text>
              </View>
              <View
                accessibilityLabel={t.insights.writtenDays(tally.days, total)}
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
  const { t, theme } = usePrefs()
  const rows: { key: string; icon: IconName; name: string; done: number; total: number }[] = [
    ...JOURNALS.map((kind) => ({
      key: kind,
      icon: journalIcon(kind),
      name: t.entries.names[kind],
      done: tallyJournal(period.days, kind).days,
      total: measured(period.days, kind, period.allTime),
    })),
    {
      key: 'both',
      icon: 'check',
      name: t.insights.bothLists,
      done: bothListsDays(period.days),
      total: Math.max(...JOURNALS.map((kind) => measured(period.days, kind, period.allTime))),
    },
  ]
  const calendar = lastWeeks(days, today, CALENDAR_WEEKS).map((day) => ({
    date: day.date,
    count: Math.min(entryCount(day), 5),
  }))

  return (
    <>
      <Panel title={t.insights.daysYouWrote} icon="journal">
        <View style={{ gap: 10 }}>
          {rows.map(({ key, icon, name, done, total }) => {
            const share = total ? Math.round((done / total) * 100) : 0
            return (
              <View key={key} accessibilityLabel={name}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon name={icon} size={18} color={theme.muted} />
                  <Text style={{ width: 92 }} numberOfLines={1}>
                    {name}
                  </Text>
                  <Meter share={share / 100} height={14} />
                  <Text weight={700} align="right" style={{ width: 42 }}>
                    {`${share}%`}
                  </Text>
                </View>
                <Text size={11} tone="muted" style={{ marginLeft: 130 }}>
                  {total ? t.daysOf(done, total) : t.noData}
                </Text>
              </View>
            )
          })}
        </View>
      </Panel>

      <Panel
        title={t.insights.everyDayWrote}
        note={
          <Text size={12} tone="muted">
            {t.insights.lastWeeks(CALENDAR_WEEKS)}
          </Text>
        }
      >
        <Calendar
          days={calendar}
          weeks={Math.ceil(calendar.length / 7)}
          describe={(count) => t.entries.wrote(count)}
        />
      </Panel>
    </>
  )
}

/** Rhythm: how much you wrote each day, one chart for each list. */
export function JournalRhythm({
  days,
  today,
  period,
  columns,
}: ViewProps & { columns: (all: { date: string; value: number }[]) => Column[] }) {
  const { t, language } = usePrefs()

  return (
    <>
      {JOURNALS.map((kind) => {
        const tally = tallyJournal(period.days, kind)
        const total = measured(period.days, kind, period.allTime)
        const before = period.allTime
          ? null
          : tally.entries -
            tallyJournal(previousDays(days, today, period.days.length), kind).entries
        return (
          <Panel key={kind} title={t.entries.names[kind]} icon={journalIcon(kind)}>
            <Hero>{tally.entries.toLocaleString(language)}</Hero>
            <Sub>{total ? t.insights.writtenDays(tally.days, total) : t.noData}</Sub>
            {before !== null && before !== 0 && (
              <Text size={13} weight={500} tone={before > 0 ? 'accent' : 'muted'}>
                {before > 0 ? t.insights.entriesMore(before) : t.insights.entriesFewer(-before)}
              </Text>
            )}
            <Columns
              label={t.entries.names[kind]}
              columns={columns(buckets(period.days, (day) => day[kind].length, period.allTime))}
            />
          </Panel>
        )
      })}
    </>
  )
}

/** Wins: your totals so far, and your busiest day in each list. */
export function JournalTiles({ period }: Pick<ViewProps, 'period'>) {
  const { t, language } = usePrefs()
  const date = (iso: string) =>
    formatDate(iso, language, { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {JOURNALS.map((kind) => {
        const tally = tallyJournal(period.history, kind)
        const first = period.history.find((day) => day[kind].length > 0)
        return (
          <View key={kind} style={{ flex: 1 }}>
            <Panel title={t.entries.names[kind]} icon={journalIcon(kind)}>
              <Hero>{tally.entries.toLocaleString(language)}</Hero>
              <Sub tone="muted" small>
                {first && tally.best
                  ? `${t.insights.since(date(first.date))} · ${t.insights.bestDayCount(tally.best.count)}`
                  : t.noData}
              </Sub>
            </Panel>
          </View>
        )
      })}
    </View>
  )
}
