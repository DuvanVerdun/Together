import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../Icon'

interface Props {
  icon: IconName
  label: string
  className?: string
  disabled?: boolean
  /** Drawn in the accent color. */
  active?: boolean
  children: (close: () => void) => ReactNode
}

/** A small panel behind one icon button. It closes with Escape or a press anywhere else. */
export function Menu({ icon, label, className = '', disabled, active, children }: Props) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onPress = (event: PointerEvent) => {
      const inside = event.target instanceof Node && anchor.current?.contains(event.target)
      if (!inside) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [open])

  return (
    <div className="menu-anchor" ref={anchor}>
      <button
        className={`ghost-icon ${className}`.trim()}
        aria-label={label}
        aria-expanded={open}
        data-has={active}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <Icon name={icon} />
      </button>
      {/* Always there, so it can also fade out. */}
      <div className="menu" inert={!open} aria-hidden={!open}>
        {children(() => setOpen(false))}
      </div>
    </div>
  )
}
