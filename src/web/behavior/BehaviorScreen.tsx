// "Same condition, new behavior": the skills you are practicing, and the reps you logged.
import { useMemo, useRef, useState } from 'react'
import {
  addChild,
  addRep,
  addRoot,
  countReps,
  countRepsSince,
  parseBackup,
  patchSkill,
  removeRep,
  removeSkill,
  setAllOpen,
  setResult,
  startOfDay,
  totalReps,
  type Skill,
} from '../../shared/behavior'
import type { PublicUser } from '../../shared/day'
import { Collapse } from '../components/Collapse'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { content, starterSkills } from './content'
import { SkillNode, type Actions } from './SkillNode'
import { useBehavior } from './useBehavior'
import './behavior.css'

interface Props {
  /** Whose skills these are. */
  owner: PublicUser
  /** Your partner's skills: you can look, not touch. */
  readOnly: boolean
}

export function BehaviorScreen({ owner, readOnly }: Props) {
  const { t, language } = usePrefs()
  const words = content[language]
  const starter = useMemo(() => () => starterSkills(language), [language])
  const { skills, state, failed, reload, change } = useBehavior(owner.id, !readOnly, starter)
  // Looking at your partner's skills: opening one only changes what you see.
  const [peeked, setPeeked] = useState<Record<string, boolean>>({})
  const [newSkill, setNewSkill] = useState('')
  const [rulesOpen, setRulesOpen] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const actions: Actions = {
    isOpen: (skill) => (readOnly ? (peeked[skill.id] ?? skill.open) : skill.open),
    toggle: (skill) => {
      if (readOnly) setPeeked({ ...peeked, [skill.id]: !(peeked[skill.id] ?? skill.open) })
      else change(patchSkill(skills, skill.id, { open: !skill.open }))
    },
    rename: (id, title) => change(patchSkill(skills, id, { title })),
    setNote: (id, note) => change(patchSkill(skills, id, { note })),
    setTarget: (id, target) => change(patchSkill(skills, id, { target })),
    addRep: (id, text) => change(addRep(skills, id, text, Date.now())),
    addChild: (id, title) => change(addChild(skills, id, title)),
    removeRep: (skillId, repId) => change(removeRep(skills, skillId, repId)),
    setResult: (skillId, repId, result) => change(setResult(skills, skillId, repId, result)),
    remove: (skill) => {
      const empty = totalReps(skill) === 0 && skill.kids.length === 0
      if (empty || window.confirm(t.tree.deleteConfirm(skill.title))) {
        change(removeSkill(skills, skill.id))
      }
    },
  }

  async function importBackup(chosen: File | undefined) {
    if (file.current) file.current.value = ''
    if (!chosen) return
    try {
      const incoming = parseBackup(await chosen.text())
      if (window.confirm(t.tree.importConfirm)) change(incoming)
    } catch {
      window.alert(t.tree.importBad)
    }
  }

  function expandAll(open: boolean) {
    if (readOnly) {
      const every: Record<string, boolean> = {}
      const mark = (list: Skill[]) =>
        list.forEach((s) => {
          every[s.id] = open
          mark(s.kids)
        })
      mark(skills)
      setPeeked(every)
    } else {
      change(setAllOpen(skills, open))
    }
  }

  if (state === 'loading') return <p className="muted">{t.loading}</p>
  if (state === 'error') {
    return (
      <div>
        <p className="error">{t.noConnection}</p>
        <button onClick={reload}>{t.retry}</button>
      </div>
    )
  }

  return (
    <div className="behavior">
      <header className="page-header">
        <div>
          <h1 className="hero">
            {words.headline[0]} <em>{words.headline[1]}</em>
          </h1>
          <p>{readOnly ? t.tree.readOnly(owner.name) : words.sub}</p>
        </div>
      </header>

      <div className="behavior-bar">
        <span className="stat">
          {t.tree.todayCount} <b>{countRepsSince(skills, startOfDay(Date.now()))}</b>
          <span aria-hidden> · </span>
          {t.tree.totalCount} <b>{countReps(skills)}</b>
        </span>
        <span className="behavior-tools">
          <button onClick={() => expandAll(true)}>{t.tree.expandAll}</button>
          <button onClick={() => expandAll(false)}>{t.tree.collapseAll}</button>
          {!readOnly && (
            <>
              <button onClick={() => file.current?.click()}>
                <Icon name="image" size={16} />
                {t.tree.importBackup}
              </button>
              <input
                ref={file}
                type="file"
                accept=".json,application/json"
                hidden
                aria-label={t.tree.importBackup}
                onChange={(e) => void importBackup(e.target.files?.[0])}
              />
            </>
          )}
        </span>
      </div>

      {failed && (
        <p className="error" role="alert">
          {t.tree.saveFailed}
        </p>
      )}

      <div className="behavior-list slim-scroll">
        <div className="rules">
          <button
            className="rules-head"
            aria-expanded={rulesOpen}
            onClick={() => setRulesOpen(!rulesOpen)}
          >
            {words.rulesTitle} <span className="rules-count">{words.rules.length}</span>
          </button>
          <Collapse open={rulesOpen}>
            <ul>
              {words.rules.map((rule) => (
                <li key={rule.lead}>
                  <b>{rule.lead}</b>
                  {rule.text}
                </li>
              ))}
            </ul>
            <p className="legend">
              {words.legend.map((item) => (
                <span key={item.key} className="tag">
                  <i>{item.key}</i>
                  {item.label}
                </span>
              ))}
            </p>
          </Collapse>
        </div>
        <div className="tree">
          {skills.length === 0 && (
            <p className="muted empty">{readOnly ? t.tree.emptyTheirs : t.tree.empty}</p>
          )}
          {skills.map((skill, index) => (
            <SkillNode
              key={skill.id}
              skill={skill}
              depth={0}
              index={index}
              readOnly={readOnly}
              actions={actions}
            />
          ))}
        </div>
      </div>

      {!readOnly && (
        <form
          className="rep-add new-skill"
          onSubmit={(e) => {
            e.preventDefault()
            if (!newSkill.trim()) return
            change(addRoot(skills, newSkill))
            setNewSkill('')
          }}
        >
          <input
            className="field"
            placeholder={t.tree.newSkill}
            aria-label={t.tree.newSkill}
            autoComplete="off"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
          />
          <button className="go" type="submit" disabled={!newSkill.trim()}>
            {t.tree.add}
          </button>
        </form>
      )}
    </div>
  )
}
