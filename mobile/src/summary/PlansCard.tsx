import { ScrollView, View } from 'react-native'
import type { Day } from '@shared/day'
import { tallyPlans, type PlanTally } from '@shared/stats'
import { formatDate } from '@web/format'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { RADIUS } from '../theme'
import { Meter, Rule, Text } from '../ui'
import { Hero } from './charts'

interface Props {
  days: Day[]
  tally: PlanTally
  today: string
  /** One row per month instead of one per plan, for long periods. */
  byMonth: boolean
}

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** "4 of 6", or a dash while there is nothing to judge. */
function useScore() {
  const { t } = usePrefs()
  return ({ done, total }: PlanTally) => (total ? t.outOf(done, total) : '—')
}

/** How many of the plans you wrote were done, and the list of them. */
export function PlansCard({ days, tally, today, byMonth }: Props) {
  const { t, theme } = usePrefs()
  const score = useScore()
  const written = days.filter((day) => day.plan).reverse()
  const months = [...new Set(written.map((day) => day.date.slice(0, 7)))]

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
      <Hero>{score(tally)}</Hero>
      {written.length === 0 ? (
        <Text tone="muted" style={{ marginTop: 12 }}>
          {t.plan.nonePast}
        </Text>
      ) : (
        <ScrollView nestedScrollEnabled style={{ maxHeight: 320, marginTop: 12 }}>
          {byMonth
            ? months.map((month) => (
                <MonthRow
                  key={month}
                  month={month}
                  tally={tallyPlans(
                    written.filter((day) => day.date.startsWith(month)),
                    today,
                  )}
                />
              ))
            : written.map((day) => <PlanRow key={day.date} day={day} today={today} />)}
        </ScrollView>
      )}
    </View>
  )
}

function MonthRow({ month, tally }: { month: string; tally: PlanTally }) {
  const { language } = usePrefs()
  const score = useScore()
  const share = tally.total ? tally.done / tally.total : 0

  return (
    <View>
      <Rule />
      <View style={{ paddingVertical: 10, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Text>
            {upper(formatDate(`${month}-01`, language, { month: 'long', year: 'numeric' }))}
          </Text>
          <Text weight={700}>{score(tally)}</Text>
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
  const status = day.planDone ? 'done' : day.date < today ? 'missed' : 'pending'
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
            {upper(
              formatDate(day.date, language, { weekday: 'short', month: 'short', day: 'numeric' }),
            )}
          </Text>
          <Text tone={status === 'missed' ? 'muted' : 'text'}>{day.plan}</Text>
        </View>
      </View>
    </View>
  )
}
