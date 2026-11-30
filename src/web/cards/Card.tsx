import type { ReactNode } from 'react'
import type { Habit } from '../../shared/day'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import './cards.css'

interface Props {
  habit: Habit | 'plan'
  done: boolean
  readOnly: boolean
  note?: string
  /** Shown at the right of the title. */
  value?: ReactNode
  /** Extra button in the header (stays usable in read-only mode). */
  action?: ReactNode
  children: ReactNode
}

export function Card({ habit, done, readOnly, note, value, action, children }: Props) {
  const { t } = usePrefs()
  const title = habit === 'plan' ? t.plan.title : t.habits[habit]
  return (
    <section className="card" data-habit={habit} data-done={done} aria-label={title}>
      <header>
        {/* The icon filling with color is the only "done" signal. */}
        <span
          className="badge"
          role={done ? 'img' : undefined}
          aria-label={done ? t.achieved : undefined}
        >
          <Icon name={habit} />
        </span>
        <h2>
          {title}
          {note && <small>{note}</small>}
        </h2>
        {value && <fieldset disabled={readOnly}>{value}</fieldset>}
        {action}
      </header>
      <fieldset className="card-body" disabled={readOnly}>
        {children}
      </fieldset>
    </section>
  )
}
