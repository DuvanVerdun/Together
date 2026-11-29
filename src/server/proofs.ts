import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { PROOF_KINDS, PROOF_MAX_BYTES, PROOF_TYPES, type ProofKind } from '../shared/day'
import { requireUser } from './auth'
import { isLoggableDate } from './days'
import type { AppContext } from './env'

const validTarget = createMiddleware<AppContext>(async (c, next) => {
  const date = c.req.param('date') ?? ''
  const kind = c.req.param('kind') ?? ''
  if (!isLoggableDate(date) || !PROOF_KINDS.includes(kind as ProofKind)) {
    return c.json({ error: 'Invalid request' }, 400)
  }
  await next()
})

export const proofs = new Hono<AppContext>()
  .use(requireUser)
  // Either person can look.
  .get('/:date/:kind', validTarget, async (c) => {
    const { date, kind } = c.req.param()
    const userId = c.req.query('user') ?? c.var.userId
    const row = await c.env.DB.prepare(
      'SELECT mime, data FROM proofs WHERE user_id = ? AND date = ? AND kind = ?',
    )
      .bind(userId, date, kind)
      .first<{ mime: string; data: number[] }>()
    if (!row) return c.json({ error: 'Not found' }, 404)
    return c.body(new Uint8Array(row.data), 200, {
      'Content-Type': row.mime,
      'X-Content-Type-Options': 'nosniff',
    })
  })
  // Only the owner can add or remove.
  .put('/:date/:kind', validTarget, async (c) => {
    const { date, kind } = c.req.param()
    const mime = c.req.header('Content-Type') ?? ''
    if (!(PROOF_TYPES as readonly string[]).includes(mime)) {
      return c.json({ error: 'Only images are allowed' }, 415)
    }
    const data = await c.req.arrayBuffer()
    if (data.byteLength === 0 || data.byteLength > PROOF_MAX_BYTES) {
      return c.json({ error: 'Image is empty or too large' }, 413)
    }
    await c.env.DB.batch([
      // The day must exist for the proof to show up when listing days.
      c.env.DB.prepare('INSERT OR IGNORE INTO days (user_id, date) VALUES (?, ?)').bind(
        c.var.userId,
        date,
      ),
      c.env.DB.prepare(
        'INSERT OR REPLACE INTO proofs (user_id, date, kind, mime, data) VALUES (?, ?, ?, ?, ?)',
      ).bind(c.var.userId, date, kind, mime, data),
    ])
    return c.body(null, 204)
  })
  .delete('/:date/:kind', validTarget, async (c) => {
    const { date, kind } = c.req.param()
    await c.env.DB.prepare('DELETE FROM proofs WHERE user_id = ? AND date = ? AND kind = ?')
      .bind(c.var.userId, date, kind)
      .run()
    return c.body(null, 204)
  })
