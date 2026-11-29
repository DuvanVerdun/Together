import type { ReactNode } from 'react'
import { addDays } from '../../shared/dates'
import { doneCount, HABITS, type ProofKind, type PublicUser } from '../../shared/day'
import { dayOn } from '../../shared/stats'
import { api } from '../api'
import { ActivityCard } from '../cards/ActivityCard'
import { DurationCard } from '../cards/DurationCard'
import { EatCard } from '../cards/EatCard'
import { ProofButton } from '../cards/ProofButton'
import { SleepCard } from '../cards/SleepCard'
import { formatDate } from '../format'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'

interface Props {
  owner: PublicUser
  history: DaysApi
  readOnly: boolean
  date: string
  today: string
  onDateChange: (date: string) => void
  children?: ReactNode
}

/** One day: the five inputs. */
export function DayView({ owner, history, readOnly, date, today, onDateChange, children }: Props) {
  const { t, language } = usePrefs()
  const day = dayOn(history.days, date)
  const done = doneCount(day)
  const relative = date === today ? t.today : date === addDays(today, -1) ? t.yesterday : null
  const fullDate = formatDate(date, language, { weekday: 'short', month: 'short', day: 'numeric' })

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
      <nav className="date-nav">
        <button
          className="icon-button"
          aria-label={t.previousDay}
          onClick={() => onDateChange(addDays(date, -1))}
        >
          ‹
        </button>
        {/* Tapping the date jumps back to today. */}
        <button className="date-label" onClick={() => onDateChange(today)}>
          <strong>{relative ?? fullDate}</strong>
          {relative && <small>{fullDate}</small>}
        </button>
        <button
          className="icon-button"
          aria-label={t.nextDay}
          disabled={date >= today}
          onClick={() => onDateChange(addDays(date, 1))}
        >
          ›
        </button>
      </nav>

      {readOnly && <p className="banner">{t.viewing(owner.name)}</p>}

      <div className="progress">
        <div className="progress-bar" aria-hidden>
          {HABITS.map((habit, i) => (
            <span key={habit} data-on={i < done} />
          ))}
        </div>
        <strong key={done} className={done === HABITS.length ? 'celebrate' : undefined}>
          {done === HABITS.length ? t.perfectDay : t.progress(done, HABITS.length)}
        </strong>
      </div>

      {children}

      {/* A new key per person and day resets anything half typed. */}
      <div className="cards" key={`${owner.id}-${date}`}>
        <DurationCard
          habit="work"
          minutes={day.workMin}
          readOnly={readOnly}
          onChange={(workMin) => history.save(date, { workMin })}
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
        <DurationCard
          habit="meditation"
          minutes={day.meditationMin}
          readOnly={readOnly}
          onChange={(meditationMin) => history.save(date, { meditationMin })}
        />
      </div>
    </div>
  )
}
