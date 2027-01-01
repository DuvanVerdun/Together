import { capitalize, formatDate } from '@client/format'
import { planScore, plansByMonth, planStatus, writtenPlans } from '@client/summary/overview'
import type { ViewProps } from '@client/summary/period'
import type { Day } from '@shared/day'
import type { PlanTally } from '@shared/stats'
import { ScrollView, View } from 'react-native'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { RADIUS } from '../theme'
import { Meter, Rule, Text } from '../ui'
import { Hero } from './charts'

/** How many of the plans you wrote were done, and the list of them. */
export function PlansCard({ today, period }: ViewProps) {
  const { t, theme } = usePrefs()
  const written = writtenPlans(period.days)

  return (
    <View
      accessibilityLabel={t.plansDone}
      style={{
        padding: 16,
        borderRadius: RADIUS,
        borderWidth: 1,
        borderColor: theme.line,
        backgroundColor: theme.surface,
      }}
    >
      <Text weight={600} tone="muted">
        {t.plansDone}
      </Text>
      <Hero>{planScore(period.stats.plans, t)}</Hero>
      {written.length === 0 ? (
        <Text tone="muted" style={{ marginTop: 12 }}>
          {t.plan.nonePast}
        </Text>
      ) : (
        <ScrollView nestedScrollEnabled style={{ maxHeight: 320, marginTop: 12 }}>
          {period.allTime
            ? plansByMonth(written, today).map((row) => <MonthRow key={row.month} {...row} />)
            : written.map((day) => <PlanRow key={day.date} day={day} today={today} />)}
        </ScrollView>
      )}
    </View>
  )
}

function MonthRow({ month, tally }: { month: string; tally: PlanTally }) {
  const { t, language } = usePrefs()
  const share = tally.total ? tally.done / tally.total : 0

  return (
    <View>
      <Rule />
      <View style={{ paddingVertical: 10, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Text>
            {capitalize(formatDate(`${month}-01`, language, { month: 'long', year: 'numeric' }))}
          </Text>
          <Text weight={700}>{planScore(tally, t)}</Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Meter share={share} />
        </View>
      </View>
    </View>
  )
}

function PlanRow({ day, today }: { day: Day; today: string }) {
  const { t, theme, language } = usePrefs()
  const status = planStatus(day, today)
  const label = { done: t.done, missed: t.plan.missed, pending: t.plan.pending }[status]

  return (
    <View>
      <Rule />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
        <View
          accessibilityLabel={label}
          style={{
            width: 22,
            height: 22,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 11,
            borderWidth: 2,
            borderColor: status === 'missed' ? theme.line : theme.accent,
            backgroundColor: status === 'done' ? theme.accent : 'transparent',
          }}
        >
          {status === 'done' && <Icon name="check" size={14} color={theme.accentInk} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text size={12} tone="muted">
            {capitalize(
              formatDate(day.date, language, { weekday: 'short', month: 'short', day: 'numeric' }),
            )}
          </Text>
          <Text tone={status === 'missed' ? 'muted' : 'text'}>{day.plan}</Text>
        </View>
      </View>
    </View>
  )
}
