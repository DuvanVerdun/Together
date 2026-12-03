// "Same condition, new behavior": a tree of skills, each with the reps you logged.
// Everything here is pure, so both the server and the app can use it.

/** One logged attempt inside a skill. */
export interface Rep {
  id: string
  text: string
  result: string
  /** Unix ms. */
  at: number
}

/** A node in the tree: a skill, a sub-skill, or a condition (leaf). */
export interface Skill {
  id: string
  /** The condition / name. */
  title: string
  /** Behavior: what I will do. */
  note: string
  /** Metric: rep goal. 0 = no goal. */
  target: number
  open: boolean
  kids: Skill[]
  reps: Rep[]
}

export type SkillPatch = Partial<Pick<Skill, 'title' | 'note' | 'target' | 'open'>>

export const uid = (): string => Math.random().toString(36).slice(2, 9)

export function createSkill(
  title: string,
  extra: Partial<Omit<Skill, 'id' | 'title'>> = {},
): Skill {
  return { id: uid(), title, note: '', target: 0, open: false, kids: [], reps: [], ...extra }
}

const normalizeTarget = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0)

/** Apply `fn` to the skill with `id` anywhere in the tree. Never mutates. */
export function mapSkill(list: readonly Skill[], id: string, fn: (s: Skill) => Skill): Skill[] {
  return list.map((s) => (s.id === id ? fn(s) : { ...s, kids: mapSkill(s.kids, id, fn) }))
}

export function findSkill(list: readonly Skill[], id: string): Skill | undefined {
  for (const s of list) {
    if (s.id === id) return s
    const hit = findSkill(s.kids, id)
    if (hit) return hit
  }
  return undefined
}

export function patchSkill(list: readonly Skill[], id: string, patch: SkillPatch): Skill[] {
  return mapSkill(list, id, (s) => ({
    ...s,
    ...patch,
    target: patch.target === undefined ? s.target : normalizeTarget(patch.target),
  }))
}

export function addRoot(list: readonly Skill[], title: string): Skill[] {
  const t = title.trim()
  return t ? [...list, createSkill(t, { open: true })] : [...list]
}

export function addChild(list: readonly Skill[], parentId: string, title: string): Skill[] {
  const t = title.trim()
  if (!t) return [...list]
  return mapSkill(list, parentId, (s) => ({ ...s, open: true, kids: [...s.kids, createSkill(t)] }))
}

export function addRep(list: readonly Skill[], skillId: string, text: string, at: number): Skill[] {
  const t = text.trim()
  if (!t) return [...list]
  return mapSkill(list, skillId, (s) => ({
    ...s,
    reps: [{ id: uid(), text: t, result: '', at }, ...s.reps],
  }))
}

export function removeRep(list: readonly Skill[], skillId: string, repId: string): Skill[] {
  return mapSkill(list, skillId, (s) => ({ ...s, reps: s.reps.filter((r) => r.id !== repId) }))
}

export function setResult(
  list: readonly Skill[],
  skillId: string,
  repId: string,
  result: string,
): Skill[] {
  return mapSkill(list, skillId, (s) => ({
    ...s,
    reps: s.reps.map((r) => (r.id === repId ? { ...r, result } : r)),
  }))
}

export function removeSkill(list: readonly Skill[], id: string): Skill[] {
  return list.filter((s) => s.id !== id).map((s) => ({ ...s, kids: removeSkill(s.kids, id) }))
}

export function setAllOpen(list: readonly Skill[], open: boolean): Skill[] {
  return list.map((s) => ({ ...s, open, kids: setAllOpen(s.kids, open) }))
}

/** Reps in this skill and everything under it. */
export function totalReps(s: Skill): number {
  return s.reps.length + s.kids.reduce((sum, k) => sum + totalReps(k), 0)
}

export const countReps = (list: readonly Skill[]): number =>
  list.reduce((sum, s) => sum + totalReps(s), 0)

export function countRepsSince(list: readonly Skill[], since: number): number {
  return list.reduce(
    (sum, s) => sum + s.reps.filter((r) => r.at >= since).length + countRepsSince(s.kids, since),
    0,
  )
}

/** 0-100, based on this skill's own reps vs its target. */
export function progress(s: Skill): number {
  return s.target > 0 ? Math.min(100, (s.reps.length / s.target) * 100) : 0
}

export function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

// ---- Reading untrusted data (the server, imported files) ----

type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string => (typeof v === 'string' ? v : '')
const notNull = <T>(v: T | null): v is T => v !== null

function parseRep(v: unknown): Rep | null {
  if (!isObj(v) || typeof v.text !== 'string') return null
  const at = typeof v.at === 'number' && Number.isFinite(v.at) ? v.at : Date.now()
  return { id: str(v.id) || uid(), text: v.text, result: str(v.result), at }
}

function parseSkill(v: unknown): Skill | null {
  if (!isObj(v) || typeof v.title !== 'string') return null
  const target = typeof v.target === 'number' && Number.isFinite(v.target) ? v.target : 0
  return {
    id: str(v.id) || uid(),
    title: v.title,
    note: str(v.note),
    target: Math.max(0, Math.floor(target)),
    open: v.open === true,
    kids: parseList(v.kids),
    reps: (Array.isArray(v.reps) ? (v.reps as unknown[]) : []).map(parseRep).filter(notNull),
  }
}

function parseList(v: unknown): Skill[] {
  return Array.isArray(v) ? (v as unknown[]).map(parseSkill).filter(notNull) : []
}

/** Validates untrusted input. Fills defaults and drops junk. */
export function parseSkills(input: unknown): Skill[] {
  if (!Array.isArray(input)) throw new TypeError('Expected an array of skills')
  return parseList(input)
}

/**
 * Reads a backup file from the standalone "Same condition, new behavior" app: either
 * `{ app, v, savedAt, data }` or a bare array.
 */
export function parseBackup(text: string): Skill[] {
  const json: unknown = JSON.parse(text)
  if (Array.isArray(json)) return parseSkills(json)
  if (isObj(json) && 'data' in json) return parseSkills(json.data)
  throw new TypeError('Not a backup file')
}
