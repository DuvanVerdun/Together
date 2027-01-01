import type { DaysApi } from '../../client/useDays'
import type { WorkApi } from '../../client/useWork'
import type { PublicUser } from '../../shared/day'
import { dayOn, isPerfect } from '../../shared/stats'
import { ActivityCard } from '../cards/ActivityCard'
import { EatCard } from '../cards/EatCard'
import { MeditationCard } from '../cards/MeditationCard'
import { PlanCard } from '../cards/PlanCard'
import { SleepCard } from '../cards/SleepCard'
import { WorkCard } from '../cards/WorkCard'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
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

/** One day: the plan and the five habits. Only today's plan can be written. */
export function DayView(props: Props) {
  const { owner, partner, history, work, meditation, readOnly, date, today, onDateChange } = props
  const { t } = usePrefs()
  const day = dayOn(history.days, date)

  return (
    <div className="day">
      <DayHeader date={date} today={today} onDateChange={onDateChange}>
        {readOnly && <p>{t.readOnly}</p>}
        {isPerfect(day) && (
          <p className="perfect">
            <Icon name="star" size={16} /> {t.perfectDay}
          </p>
        )}
        {readOnly && (
          <button
            // A new button, so the browser drops the hand cursor without waiting for the mouse to move.
            key={String(day.cheered)}
            className="chip cheer"
            aria-pressed={day.cheered}
            disabled={day.cheered}
            onClick={() => history.cheer(date)}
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
      </DayHeader>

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
      </div>
    </div>
  )
}
