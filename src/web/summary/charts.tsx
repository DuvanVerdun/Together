import type { ReactNode } from 'react'
import type { Share } from '../../client/summary/period'
import type { Column } from '../../client/summary/rhythm'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'

/** A card with a small title, as every insight is framed. */
export function Panel({
  title,
  icon,
  note,
  className = '',
  children,
}: {
  title: string
  icon?: IconName
  /** Quiet text at the right of the title. */
  note?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`card panel ${className}`} aria-label={title}>
      <header>
        {icon && <Icon name={icon} size={18} />}
        <h2>{title}</h2>
        {note && <small>{note}</small>}
      </header>
      {children}
    </section>
  )
}

/** A half ring filled up to `percent`. */
export function Gauge({ percent, label }: { percent: number; label: string }) {
  const arc = 'M10 62a50 50 0 0 1 100 0'
  return (
    <div className="gauge" role="img" aria-label={label}>
      <svg viewBox="0 0 120 68" aria-hidden>
        <path className="gauge-track" d={arc} />
        {percent > 0 && (
          <path
            className="gauge-fill"
            d={arc}
            pathLength={100}
            strokeDasharray={`${percent} 100`}
          />
        )}
      </svg>
      <strong>{percent}%</strong>
    </div>
  )
}

/** Vertical bars from a shared baseline, with an optional dashed reference line. */
export function Columns({
  columns,
  label,
  reference,
  highlight,
}: {
  columns: Column[]
  label: string
  reference?: { value: number; title: string }
  /** Draws only this bar in color. */
  highlight?: number
}) {
  const top = Math.max(reference?.value ?? 0, ...columns.map((column) => column.value), 1)
  return (
    <div className="columns" role="img" aria-label={label}>
      <div className="columns-plot">
        {columns.map((column, index) => (
          <span key={column.key} title={column.title}>
            <i
              data-quiet={highlight !== undefined && highlight !== index}
              style={{ height: `${(column.value / top) * 100}%` }}
            />
          </span>
        ))}
        {reference && (
          <em style={{ bottom: `${(reference.value / top) * 100}%` }}>{reference.title}</em>
        )}
      </div>
      <div className="columns-ticks" aria-hidden>
        {columns.map((column) => (
          <span key={column.key}>{column.tick}</span>
        ))}
      </div>
    </div>
  )
}

export function Legend({ items }: { items: [kind: string, label: string][] }) {
  return (
    <div className="chart-legend">
      {items.map(([kind, label]) => (
        <span key={kind}>
          <i data-kind={kind} />
          {label}
        </span>
      ))}
    </div>
  )
}

/** A thin bar filled to a share between 0 and 1. */
export function Meter({ share }: { share: number }) {
  return (
    <span className="meter" aria-hidden>
      <span style={{ width: `${Math.min(share, 1) * 100}%` }} />
    </span>
  )
}

/** How often each thing was done, as a list of bars. */
export function Shares({ rows }: { rows: Share[] }) {
  const { t } = usePrefs()
  return (
    <ul className="ranked">
      {rows.map(({ key, icon, name, done, total, percent }) => (
        <li key={key} aria-label={name}>
          <Icon name={icon} size={18} />
          <span>{name}</span>
          <Meter share={percent / 100} />
          <strong>{percent}%</strong>
          <small>{total ? t.daysOf(done, total) : t.noData}</small>
        </li>
      ))}
    </ul>
  )
}
