/** The Two halves mark, drawn in the text color: one half for each of you. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      <path d="M48 10A33 33 0 0 0 48 76Z" />
      <path d="M52 24A33 33 0 0 1 52 90Z" />
    </svg>
  )
}
