import { describe, expect, it } from 'vitest'
import {
  addChild,
  addRep,
  addRoot,
  countReps,
  countRepsSince,
  createSkill,
  findSkill,
  parseBackup,
  parseSkills,
  patchSkill,
  progress,
  removeRep,
  removeSkill,
  setAllOpen,
  setResult,
  startOfDay,
  totalReps,
  type Skill,
} from './behavior'

const tree = (): Skill[] => {
  const leaf = createSkill('leaf', { target: 4 })
  const root = createSkill('root', { kids: [leaf] })
  return [root]
}
const leafOf = (t: Skill[]): Skill => t[0]!.kids[0]!

describe('behavior tree', () => {
  it('adds a root, trimmed and open; ignores blank', () => {
    const t = addRoot([], '  Get users ')
    expect(t).toHaveLength(1)
    expect(t[0]).toMatchObject({ title: 'Get users', open: true })
    expect(addRoot(t, '   ')).toHaveLength(1)
  })

  it('adds a child and opens the parent; ignores blank', () => {
    const before = tree()
    const after = addChild(before, before[0]!.id, ' new ')
    expect(after[0]!.kids.map((k) => k.title)).toEqual(['leaf', 'new'])
    expect(after[0]!.open).toBe(true)
    expect(addChild(before, before[0]!.id, ' ')[0]!.kids).toHaveLength(1)
  })

  it('adds reps newest first, never mutating the input', () => {
    const t = tree()
    const id = leafOf(t).id
    const a = addRep(t, id, 'one', 1)
    const b = addRep(a, id, 'two', 2)
    expect(leafOf(b).reps.map((r) => r.text)).toEqual(['two', 'one'])
    expect(leafOf(t).reps).toHaveLength(0)
    expect(countReps(addRep(t, id, '  ', 3))).toBe(0)
  })

  it('sets a result and removes a rep', () => {
    const base = tree()
    const id = leafOf(base).id
    const a = addRep(base, id, 'hook', 5)
    const repId = leafOf(a).reps[0]!.id
    const b = setResult(a, id, repId, '10k views')
    expect(leafOf(b).reps[0]!.result).toBe('10k views')
    expect(leafOf(removeRep(b, id, repId)).reps).toHaveLength(0)
  })

  it('ignores unknown skill ids', () => {
    expect(countReps(addRep(tree(), 'nope', 'x', 1))).toBe(0)
  })

  it('patches a skill and normalizes target', () => {
    const t = tree()
    const id = leafOf(t).id
    expect(leafOf(patchSkill(t, id, { target: 7.9 })).target).toBe(7)
    expect(leafOf(patchSkill(t, id, { target: -3 })).target).toBe(0)
    expect(leafOf(patchSkill(t, id, { target: Number.NaN })).target).toBe(0)
    expect(leafOf(patchSkill(t, id, { title: 'new' })).target).toBe(4)
  })

  it('removes a skill anywhere in the tree', () => {
    const t = tree()
    expect(removeSkill(t, leafOf(t).id)[0]!.kids).toHaveLength(0)
    expect(removeSkill(t, t[0]!.id)).toHaveLength(0)
  })

  it('opens and collapses everything', () => {
    const t = setAllOpen(tree(), true)
    expect(t[0]!.open && leafOf(t).open).toBe(true)
    const c = setAllOpen(t, false)
    expect(c[0]!.open || leafOf(c).open).toBe(false)
  })

  it('counts reps in total and since a time', () => {
    const t = tree()
    const id = leafOf(t).id
    const a = addRep(addRep(t, id, 'old', 100), id, 'new', 5000)
    expect(totalReps(a[0]!)).toBe(2)
    expect(countReps(a)).toBe(2)
    expect(countRepsSince(a, 1000)).toBe(1)
  })

  it('computes progress, capped at 100', () => {
    const t = tree()
    const id = leafOf(t).id
    const two = addRep(addRep(t, id, 'a', 1), id, 'b', 2)
    expect(progress(leafOf(two))).toBe(50)
    expect(progress(t[0]!)).toBe(0)
    const six = [1, 2, 3, 4, 5, 6].reduce((acc, n) => addRep(acc, id, `r${n}`, n), t)
    expect(progress(leafOf(six))).toBe(100)
  })

  it('finds a skill by id', () => {
    const t = tree()
    expect(findSkill(t, leafOf(t).id)?.title).toBe('leaf')
    expect(findSkill(t, 'missing')).toBeUndefined()
  })

  it('startOfDay returns local midnight', () => {
    const d = new Date(startOfDay(Date.now()))
    expect([d.getHours(), d.getMinutes(), d.getSeconds()]).toEqual([0, 0, 0])
  })
})

describe('parseSkills', () => {
  it('rejects non-arrays', () => {
    expect(() => parseSkills({})).toThrow(TypeError)
    expect(() => parseSkills('x')).toThrow(TypeError)
  })

  it('fills defaults and keeps valid data', () => {
    const [s] = parseSkills([{ title: 'A', kids: [{ title: 'B', target: 3.7 }] }])
    expect(s).toMatchObject({ title: 'A', note: '', target: 0, open: false })
    expect(s!.id).toBeTruthy()
    expect(s!.kids[0]).toMatchObject({ title: 'B', target: 3 })
  })

  it('drops junk entries and bad numbers', () => {
    const out = parseSkills([
      null,
      5,
      { nope: 1 },
      { title: 'ok', target: -4, reps: [{ text: 'r', at: 'x' }, { text: 1 }, 7] },
    ])
    expect(out).toHaveLength(1)
    expect(out[0]!.target).toBe(0)
    expect(out[0]!.reps).toHaveLength(1)
    expect(typeof out[0]!.reps[0]!.at).toBe('number')
  })
})

describe('parseBackup', () => {
  it('reads the backup file of the standalone app', () => {
    const file = JSON.stringify({ app: 'scnb', v: 2, savedAt: 5, data: [{ title: 'A' }] })
    expect(parseBackup(file).map((s) => s.title)).toEqual(['A'])
  })

  it('reads an older bare list', () => {
    expect(parseBackup('[{"title":"B"}]').map((s) => s.title)).toEqual(['B'])
  })

  it('refuses anything else', () => {
    expect(() => parseBackup('{"hello":1}')).toThrow(TypeError)
    expect(() => parseBackup('nope')).toThrow()
  })
})
