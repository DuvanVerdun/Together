import { View } from 'react-native'
import { addDays } from '@shared/dates'
import type { ProofKind, PublicUser } from '@shared/day'
import { dayOn, isPerfect } from '@shared/stats'
import { formatDate } from '@web/format'
import { api } from '../api'
import { ActivityCard } from '../cards/ActivityCard'
import { EatCard } from '../cards/EatCard'
import { MeditationCard } from '../cards/MeditationCard'
import { PlanCard } from '../cards/PlanCard'
import { ProofButton } from '../cards/ProofButton'
import { SleepCard } from '../cards/SleepCard'
import { WorkCard } from '../cards/WorkCard'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'
import type { Meditation } from '../useMeditation'
import type { WorkApi } from '../useWork'
import { Chip, GhostIcon, Tap, Text } from '../ui'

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

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** One day: the plan and the five habits. */
export function DayView(props: Props) {
  const { owner, partner, history, work, meditation, readOnly, date, today, onDateChange } = props
  const { t, theme, language } = usePrefs()
  const day = dayOn(history.days, date)
  const relative = date === today ? t.today : date === addDays(today, -1) ? t.yesterday : null
  const title = relative ?? upper(formatDate(date, language, { weekday: 'long' }))
  const subtitle = upper(
    formatDate(date, language, { weekday: relative ? 'long' : undefined, month: 'long', day: 'numeric' }),
  )

  const proof = (kind: ProofKind) => (
    <ProofButton
      src={
        day.proofs.includes(kind) ? api.proofUrl(owner.id, date, kind, history.proofVersion) : null
      }
      readOnly={readOnly}
      onAdd={(image) => history.addProof(date, kind, image)}
      onRemove={() => history.removeProof(date, kind)}
    />
  )

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4, paddingHorizontal: 4 }}>
        <View style={{ flex: 1 }}>
          <Tap accessibilityRole="button" onPress={() => onDateChange(today)}>
            <Text display size={44} style={{ lineHeight: 48 }}>
              {title}
            </Text>
          </Tap>
          <Text tone="muted">
            {subtitle}
            {readOnly && ` · ${t.readOnly}`}
          </Text>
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
              label={t.cheer(owner.name)}
              style={{ alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 14, gap: 8 }}
              onPress={() => history.cheer(date, !day.cheered)}
            >
              <Icon name="heart" size={18} color={day.cheered ? theme.accentInk : theme.muted} filled={day.cheered} />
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
        </View>
        <View style={{ flexDirection: 'row' }}>
          <GhostIcon icon="left" label={t.previousDay} size={20} onPress={() => onDateChange(addDays(date, -1))} />
          <GhostIcon icon="right" label={t.nextDay} size={20} disabled={date >= today} onPress={() => onDateChange(addDays(date, 1))} />
        </View>
      </View>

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
          proof={proof('sleep')}
          onChange={(sleep) => history.save(date, { sleep })}
        />
        <EatCard
          meals={day.meals}
          snacks={day.snacks}
          readOnly={readOnly}
          onChange={(meals) => history.save(date, { meals })}
          onSnacks={(snacks) => history.save(date, { snacks })}
        />
        <ActivityCard
          done={day.activity}
          note={day.activityNote}
          readOnly={readOnly}
          proof={proof('activity')}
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
