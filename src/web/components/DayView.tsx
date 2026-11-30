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
import type { WorkApi } from '../useWork'

interface Props {
  owner: PublicUser
  /** The person who is not signed in. */
  partner: PublicUser
  history: DaysApi
  work: WorkApi
  readOnly: boolean
  date: string
  today: string
  onDateChange: (date: string) => void
}

/** One day: the plan and the five habits. */
export function DayView(props: Props) {
  const { owner, partner, history, work, readOnly, date, today, onDateChange } = props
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
          {/* Tapping the title jumps back to today. */}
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
          {!readOnly && day.cheered && (
            <p className="cheered">
              <Icon name="heart" size={16} /> {t.cheeredBy(partner.name)}
            </p>
          )}
        </div>
        <div className="stepper">
          {readOnly && (
            <button
              className="ghost-icon cheer"
              aria-label={t.cheer(owner.name)}
              aria-pressed={day.cheered}
              title={t.cheer(owner.name)}
              onClick={() => history.cheer(date, !day.cheered)}
            >
              <Icon name="heart" size={24} />
            </button>
          )}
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

      {/* A new key per person and day resets anything half typed. */}
      <div className="cards" key={`${owner.id}-${date}`}>
        <PlanCard
          plan={day.plan}
          done={day.planDone}
          past={date < today}
          readOnly={readOnly}
          // Erasing the plan takes its check with it (the server does the same).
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
          readOnly={readOnly}
          onChange={(meals) => history.save(date, { meals })}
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
        />
      </div>
    </div>
  )
}
