import type { D1Database } from '@cloudflare/workers-types'

/** Database binding plus the settings from .dev.vars (local) or secrets (production). */
export interface Env {
  DB: D1Database
  SESSION_SECRET?: string
  PAL1_NAME?: string
  PAL1_PASSWORD?: string
  PAL2_NAME?: string
  PAL2_PASSWORD?: string
  /** Only to point somewhere other than the real ExecutionOS. */
  EXECUTIONOS_URL?: string
}

export type AppContext = {
  Bindings: Env
  Variables: { userId: string }
}
