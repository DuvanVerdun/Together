// What you set out to do, and whether you did it.
import type { Day } from '../../shared/day'
import { tallyPlans, type PlanTally } from '../../shared/stats'
import { formatDate } from '../format'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'

interface Props {
  days: Day[]
  tally: PlanTally
  today: string
  /** One row per month instead of one per plan, for long periods. */
  byMonth: boolean
}

export function PlansCard({ days, tally, today, byMonth }: Props) {
  const { t } = usePrefs()
  const score = useScore()
  // Newest first.
  const written = days.filter((day) => day.plan).reverse()
  const months = [...new Set(written.map((day) => day.date.slice(0, 7)))]

  return (
    <section className="card plans-card" aria-label={t.plansDone}>
      <h2 className="muted">{t.plansDone}</h2>
      <p className="hero-number">{score(tally)}</p>
      {written.length === 0 ? (
        <p className="muted">{t.plan.nonePast}</p>
      ) : (
        <ul className="plan-list">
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
        </ul>
      )}
    </section>
  )
}

/** "4 of 6", or a dash while there is nothing to judge. */
function useScore() {
  const { t } = usePrefs()
  return ({ done, total }: PlanTally) => (total ? t.outOf(done, total) : '—')
}

function MonthRow({ month, tally }: { month: string; tally: PlanTally }) {
  const { language } = usePrefs()
  const score = useScore()
  const share = tally.total ? tally.done / tally.total : 0

  return (
    <li className="month">
      <span>{formatDate(`${month}-01`, language, { month: 'long', year: 'numeric' })}</span>
      <strong>{score(tally)}</strong>
      <span className="meter" aria-hidden>
        <span style={{ width: `${share * 100}%` }} />
      </span>
    </li>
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
