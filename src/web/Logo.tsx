import { useId } from 'react'

/** The Two halves mark: one half for each of you, with one gradient across both. */
export function Logo({ className }: { className?: string }) {
  const sweep = useId()
  return (
    <svg className={className} viewBox="0 0 100 100" fill={`url(#${sweep})`} aria-hidden="true">
      <linearGradient id={sweep} gradientUnits="userSpaceOnUse" x1="16" y1="18" x2="84" y2="84">
        <stop offset="0" style={{ stopColor: 'var(--sweep-1)' }} />
        <stop offset="0.45" style={{ stopColor: 'var(--sweep-2)' }} />
        <stop offset="0.68" style={{ stopColor: 'var(--sweep-3)' }} />
        <stop offset="1" style={{ stopColor: 'var(--sweep-4)' }} />
      </linearGradient>
      <path d="M48 10A33 33 0 0 0 48 76Z" />
      <path d="M52 24A33 33 0 0 1 52 90Z" />
    </svg>
  )
}
