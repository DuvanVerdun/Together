import type { Context } from 'hono'
import type { z } from 'zod'
import type { AppContext } from './env'

/** The request's JSON once checked, or null if it is not what the schema asks for. */
export async function readBody<Schema extends z.ZodType>(
  c: Context<AppContext>,
  schema: Schema,
): Promise<z.output<Schema> | null> {
  const body: unknown = await c.req.json().catch(() => null)
  return schema.safeParse(body).data ?? null
}
