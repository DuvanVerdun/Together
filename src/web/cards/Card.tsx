import type { ReactNode } from 'react'
import type { Habit } from '../../shared/day'
import { HABIT_ICONS } from '../i18n'
import { usePrefs } from '../prefs'

interface Props {
  habit: Habit
  done: boolean
  readOnly: boolean
  note?: string
  /** Extra button in the header (stays usable in read-only mode). */
  action?: ReactNode
  children: ReactNode
}

export function Card({ habit, done, readOnly, note, action, children }: Props) {
  const { t } = usePrefs()
  const title = t.habits[habit]
  return (
    <section className="card" data-habit={habit} data-done={done} aria-label={title}>
      <header>
        <span aria-hidden>{HABIT_ICONS[habit]}</span>
        <h2>{title}</h2>
        {note && <small>{note}</small>}
        <span className="spacer" />
        {action}
        {done && (
          <span className="card-check" role="img" aria-label={t.achieved}>
            ✓
          </span>
        )}
      </header>
      <fieldset disabled={readOnly}>{children}</fieldset>
    </section>
  )
}
