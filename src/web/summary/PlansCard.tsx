import { formatDate } from '../../client/format'
import { planScore, plansByMonth, planStatus, writtenPlans } from '../../client/summary/overview'
import type { ViewProps } from '../../client/summary/period'
import type { Day } from '../../shared/day'
import type { PlanTally } from '../../shared/stats'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'

export function PlansCard({ today, period }: ViewProps) {
  const { t } = usePrefs()
  const written = writtenPlans(period.days)

  return (
    <section className="card plans-card" aria-label={t.plansDone}>
      <h2 className="muted">{t.plansDone}</h2>
      <p className="hero-number">{planScore(period.stats.plans, t)}</p>
      {written.length === 0 ? (
        <p className="muted">{t.plan.nonePast}</p>
      ) : (
        <ul className="plan-list slim-scroll">
          {period.allTime
            ? plansByMonth(written, today).map((row) => <MonthRow key={row.month} {...row} />)
            : written.map((day) => <PlanRow key={day.date} day={day} today={today} />)}
        </ul>
      )}
    </section>
  )
}

function MonthRow({ month, tally }: { month: string; tally: PlanTally }) {
  const { t, language } = usePrefs()
  const share = tally.total ? tally.done / tally.total : 0

  return (
    <li className="month">
      <span>{formatDate(`${month}-01`, language, { month: 'long', year: 'numeric' })}</span>
      <strong>{planScore(tally, t)}</strong>
      <span className="meter" aria-hidden>
        <span style={{ width: `${share * 100}%` }} />
      </span>
    </li>
  )
}

function PlanRow({ day, today }: { day: Day; today: string }) {
  const { t, language } = usePrefs()
  const status = planStatus(day, today)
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
