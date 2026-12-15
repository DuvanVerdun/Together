const PETAL = 'M0 0 C 64 -26 80 -104 14 -160 C -32 -118 -50 -46 0 0Z'

/** The Bloom mark, drawn in the text color. Five petals, one per habit. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="83.500 65.800 350 350"
      fill="currentColor"
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4].map((turn) => (
        <path
          key={turn}
          d={PETAL}
          transform={`translate(256 256) rotate(${turn * 72}) translate(-6 -24)`}
        />
      ))}
    </svg>
  )
}
