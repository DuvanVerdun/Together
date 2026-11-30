// What you set out to do, and whether you did it.
import type { Day } from '../../shared/day'
import type { PlanTally } from '../../shared/stats'
import { formatDate } from '../format'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'

interface Props {
  days: Day[]
  tally: PlanTally
  today: string
}

export function PlansCard({ days, tally, today }: Props) {
  const { t } = usePrefs()
  const written = days.filter((day) => day.plan).reverse()

  return (
    <section className="card plans-card" aria-label={t.plansDone}>
      <h2 className="muted">{t.plansDone}</h2>
      <p className="hero-number">{tally.total ? t.outOf(tally.done, tally.total) : '—'}</p>
      {written.length === 0 ? (
        <p className="muted">{t.plan.nonePast}</p>
      ) : (
        <ul className="plan-list">
          {written.map((day) => (
            <PlanRow key={day.date} day={day} today={today} />
          ))}
        </ul>
      )}
    </section>
  )
}

function PlanRow({ day, today }: { day: Day; today: string }) {
  const { t, language } = usePrefs()
  const status = day.planDone ? 'done' : day.date < today ? 'missed' : 'pending'
  const label = { done: t.done, missed: t.plan.missed, pending: t.plan.pending }[status]

  return (
    <li data-status={status}>
      <span className="plan-mark" role="img" aria-label={label} title={label}>
        {day.planDone && <Icon name="check" size={14} />}
      </span>
      <div>
        <small>
          {formatDate(day.date, language, { weekday: 'short', month: 'short', day: 'numeric' })}
        </small>
        <p>{day.plan}</p>
      </div>
    </li>
  )
}
