import 'react'

declare module 'react' {
  /** Styles may set the CSS variables our stylesheets read. */
  interface CSSProperties {
    [variable: `--${string}`]: string | number
  }
}
