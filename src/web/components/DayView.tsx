import { addDays } from '../../shared/dates'
import type { ProofKind, PublicUser } from '../../shared/day'
import { dayOn, isPerfect } from '../../shared/stats'
import { api } from '../api'
import { ActivityCard } from '../cards/ActivityCard'
import { EatCard } from '../cards/EatCard'
import { MeditationCard } from '../cards/MeditationCard'
import { PlanCard } from '../cards/PlanCard'
import { ProofButton } from '../cards/ProofButton'
import { SleepCard } from '../cards/SleepCard'
import { WorkCard } from '../cards/WorkCard'
import { formatDate } from '../format'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'
import type { Meditation } from '../useMeditation'
import type { WorkApi } from '../useWork'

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

/** One day: the plan and the five habits. Only today's plan can be written. */
export function DayView(props: Props) {
  const { owner, partner, history, work, meditation, readOnly, date, today, onDateChange } = props
  const { t, language } = usePrefs()
  const day = dayOn(history.days, date)
  const relative = date === today ? t.today : date === addDays(today, -1) ? t.yesterday : null
  const title = relative ?? formatDate(date, language, { weekday: 'long' })
  const subtitle = formatDate(date, language, {
    weekday: relative ? 'long' : undefined,
    month: 'long',
    day: 'numeric',
  })

  const proof = (kind: ProofKind) => (
    <ProofButton
      src={day.proofs.includes(kind) ? api.proofUrl(owner.id, date, kind) : null}
      readOnly={readOnly}
      onAdd={(file) => history.addProof(date, kind, file)}
      onRemove={() => history.removeProof(date, kind)}
    />
  )

  return (
    <div className="day">
      <header className="page-header">
        <div>
          <h1>
            <button onClick={() => onDateChange(today)}>{title}</button>
          </h1>
          <p>
            {subtitle}
            {readOnly && ` · ${t.readOnly}`}
          </p>
          {isPerfect(day) && (
            <p className="perfect">
              <Icon name="star" size={16} /> {t.perfectDay}
            </p>
          )}
          {readOnly && (
            <button
              className="chip cheer"
              aria-pressed={day.cheered}
              onClick={() => history.cheer(date, !day.cheered)}
            >
              <Icon name="heart" size={18} />
              {t.cheer(owner.name)}
            </button>
          )}
          {!readOnly && day.cheered && (
            <p className="cheered">
              <Icon name="heart" size={16} /> {t.cheeredBy(partner.name)}
            </p>
          )}
        </div>
        <div className="stepper">
          <button
            className="ghost-icon"
            aria-label={t.previousDay}
            onClick={() => onDateChange(addDays(date, -1))}
          >
            <Icon name="left" />
          </button>
          <button
            className="ghost-icon"
            aria-label={t.nextDay}
            disabled={date >= today}
            onClick={() => onDateChange(addDays(date, 1))}
          >
            <Icon name="right" />
          </button>
        </div>
      </header>

      <div className="cards" key={`${owner.id}-${date}`}>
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
          action={proof('sleep')}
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
          action={proof('activity')}
          onToggle={(activity) => history.save(date, { activity })}
          onNote={(activityNote) => history.save(date, { activityNote })}
        />
        <MeditationCard
          minutes={day.meditationMin}
          readOnly={readOnly}
          onChange={(meditationMin) => history.save(date, { meditationMin })}
          timer={date === today ? { meditation, date } : undefined}
        />
      </div>
    </div>
  )
}
