import { useEffect, useState, type ReactNode } from 'react'

/** How long opening and closing take; matches the animation in styles.css. */
const MS = 300

/**
 * Opens and closes its content smoothly. Closed, the content is not on the page at all,
 * and while it closes it can no longer be clicked or focused.
 */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)

  useEffect(() => {
    if (open) return
    const timer = setTimeout(() => setMounted(false), MS)
    return () => clearTimeout(timer)
  }, [open])

  if (!mounted) return null
  return (
    <div className="collapse" data-open={open} inert={!open}>
      <div className="collapse-inner">{children}</div>
    </div>
  )
}
