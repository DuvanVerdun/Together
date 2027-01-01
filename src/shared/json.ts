import type { z } from 'zod'

/** Saved JSON once checked, or null if it is missing, damaged or has another shape. */
export function readJson<Schema extends z.ZodType>(
  text: string | null | undefined,
  schema: Schema,
): z.output<Schema> | null {
  if (!text) return null
  try {
    return schema.safeParse(JSON.parse(text)).data ?? null
  } catch {
    return null
  }
}
