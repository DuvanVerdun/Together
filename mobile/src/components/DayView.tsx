import { capitalize } from '@client/format'
import type { DaysApi } from '@client/useDays'
import type { WorkApi } from '@client/useWork'
import type { PublicUser } from '@shared/day'
import { dayOn, isPerfect } from '@shared/stats'
import { View } from 'react-native'
import { ActivityCard } from '../cards/ActivityCard'
import { EatCard } from '../cards/EatCard'
import { MeditationCard } from '../cards/MeditationCard'
import { PlanCard } from '../cards/PlanCard'
import { SleepCard } from '../cards/SleepCard'
import { WorkCard } from '../cards/WorkCard'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Chip, Text } from '../ui'
import type { Meditation } from '../useMeditation'
import { DayHeader } from './DayHeader'

interface Props {
  owner: PublicUser
  /** The person who is not signed in. */
  partner: PublicUser
  history: DaysApi
  work: WorkApi
  meditation: Meditation
  readOnly: boolean
  date: string
  today: string
  onDateChange: (date: string) => void
}

/** One day: the plan and the five habits. */
export function DayView(props: Props) {
  const { owner, partner, history, work, meditation, readOnly, date, today, onDateChange } = props
  const { t, theme } = usePrefs()
  const day = dayOn(history.days, date)

  return (
    <View style={{ gap: 12 }}>
      <DayHeader date={date} today={today} onDateChange={onDateChange}>
        {readOnly && <Text tone="muted">{capitalize(t.readOnly)}</Text>}
        {isPerfect(day) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Icon name="star" size={16} color={theme.accent} />
            <Text weight={600} tone="accent">
              {t.perfectDay}
            </Text>
          </View>
        )}
        {readOnly && (
          <Chip
            on={day.cheered}
            locked={day.cheered}
            label={t.cheer(owner.name)}
            style={{ alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 14, gap: 8 }}
            onPress={() => history.cheer(date)}
          >
            <Icon
              name="heart"
              size={18}
              color={day.cheered ? theme.accentInk : theme.muted}
              filled={day.cheered}
            />
            <Text weight={500} tone={day.cheered ? 'ink' : 'text'}>
              {t.cheer(owner.name)}
            </Text>
          </Chip>
        )}
        {!readOnly && day.cheered && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Icon name="heart" size={16} color={theme.accent} filled />
            <Text weight={600} tone="accent">
              {t.cheeredBy(partner.name)}
            </Text>
          </View>
        )}
      </DayHeader>

      <View key={`${owner.id}-${date}`} style={{ gap: 12 }}>
        <PlanCard
          plan={day.plan}
          done={day.planDone}
          past={date < today}
          readOnly={readOnly || date < today}
          onWrite={(plan) => history.save(date, plan ? { plan } : { plan, planDone: false })}
          onToggle={(planDone) => history.save(date, { planDone })}
        />
        <WorkCard
          minutes={day.workMin}
          link={work.links?.[owner.id]}
          readOnly={readOnly}
          onLink={work.link}
          onUnlink={work.unlink}
        />
        <SleepCard
          sleep={day.sleep}
          readOnly={readOnly}
          onChange={(sleep) => history.save(date, { sleep })}
        />
        <EatCard
          meals={day.meals}
          snacks={day.snacks}
          readOnly={readOnly}
          onChange={(patch) => history.save(date, patch)}
        />
        <ActivityCard
          done={day.activity}
          note={day.activityNote}
          readOnly={readOnly}
          onToggle={(activity) => history.save(date, { activity })}
          onNote={(activityNote) => history.save(date, { activityNote })}
        />
        <MeditationCard
          minutes={day.meditationMin}
          readOnly={readOnly}
          onChange={(meditationMin) => history.save(date, { meditationMin })}
          timer={date === today ? { meditation, date } : undefined}
        />
      </View>
    </View>
  )
}
