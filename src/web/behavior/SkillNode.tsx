// One skill in the tree, and (inside it) its sub-skills and reps.
import { useState } from 'react'
import { progress, totalReps, type Rep, type Skill } from '../../shared/behavior'
import { Collapse } from '../components/Collapse'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'

/** What the tree can do. The screen decides how each one changes the data. */
export interface Actions {
  /** Whether a skill is showing its contents. */
  isOpen: (skill: Skill) => boolean
  toggle: (skill: Skill) => void
  rename: (id: string, title: string) => void
  setNote: (id: string, note: string) => void
  setTarget: (id: string, target: number) => void
  addRep: (id: string, text: string) => void
  addChild: (id: string, title: string) => void
  removeRep: (skillId: string, repId: string) => void
  setResult: (skillId: string, repId: string, result: string) => void
  remove: (skill: Skill) => void
}

/** A text box that saves when you leave it (or press Enter), not on every key. */
function TextField({
  value,
  onCommit,
  ...rest
}: { value: string; onCommit: (value: string) => void } & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange'
>) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      {...rest}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null && draft !== value) onCommit(draft)
        setDraft(null)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
    />
  )
}

const day = (at: number, locale: string) =>
  new Date(at).toLocaleDateString(locale, { month: 'short', day: 'numeric' })

function RepRow({
  skill,
  rep,
  readOnly,
  actions,
}: {
  skill: Skill
  rep: Rep
  readOnly: boolean
  actions: Actions
}) {
  const { t, language } = usePrefs()
  return (
    <div className="rep">
      <span className="rep-dot" />
      <div className="rep-main">
        <div className="rep-text">{rep.text}</div>
        {readOnly ? (
          <div className="rep-result muted">{rep.result || t.tree.noResult}</div>
        ) : (
          <TextField
            className="rep-result"
            placeholder={t.tree.result}
            aria-label={t.tree.result}
            value={rep.result}
            onCommit={(result) => actions.setResult(skill.id, rep.id, result)}
          />
        )}
      </div>
      <span className="rep-date">{day(rep.at, language)}</span>
      {!readOnly && (
        <button
          className="ghost-icon"
          aria-label={t.tree.deleteRep}
          onClick={() => actions.removeRep(skill.id, rep.id)}
        >
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  )
}

/** The row where you log a rep, or turn what you typed into a sub-skill. */
function AddRow({ skill, actions }: { skill: Skill; actions: Actions }) {
  const { t } = usePrefs()
  const [text, setText] = useState('')
  const ready = text.trim() !== ''
  const run = (apply: (id: string, text: string) => void) => {
    if (!ready) return
    apply(skill.id, text)
    setText('')
  }
  return (
    <div className="rep-add">
      <input
        className="field"
        placeholder={t.tree.whatIDid}
        aria-label={t.tree.whatIDid}
        autoComplete="off"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') run(actions.addRep)
        }}
      />
      <button title={t.tree.addSubHint} disabled={!ready} onClick={() => run(actions.addChild)}>
        {t.tree.addSub}
      </button>
      <button className="go" disabled={!ready} onClick={() => run(actions.addRep)}>
        {t.tree.addRep}
      </button>
    </div>
  )
}

interface Props {
  skill: Skill
  depth: number
  index: number
  readOnly: boolean
  actions: Actions
}

export function SkillNode({ skill, depth, index, readOnly, actions }: Props) {
  const { t } = usePrefs()
  const root = depth === 0
  const open = actions.isOpen(skill)
  const hasTarget = skill.target > 0
  const count = hasTarget
    ? `${skill.reps.length} / ${skill.target}`
    : root
      ? t.tree.reps(totalReps(skill))
      : String(totalReps(skill))
  // A root that only groups sub-skills has no behavior or goal of its own.
  const showSpec = !(root && skill.kids.length > 0)

  return (
    <div className="node" data-root={root} data-open={open}>
      <div className="node-head">
        <button
          className="ghost-icon caret"
          aria-label={`${t.tree.toggle}: ${skill.title}`}
          aria-expanded={open}
          onClick={() => actions.toggle(skill)}
        >
          <Icon name="right" size={18} />
        </button>
        {root && <span className="node-index">{index + 1}</span>}
        {readOnly ? (
          <span className="node-title">{skill.title}</span>
        ) : (
          <TextField
            className="node-title"
            aria-label={t.tree.condition}
            value={skill.title}
            onCommit={(title) => actions.rename(skill.id, title)}
          />
        )}
        <span className="node-count">{count}</span>
        {!readOnly && (
          <button
            className="ghost-icon"
            aria-label={`${t.tree.delete}: ${skill.title}`}
            onClick={() => actions.remove(skill)}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>
      {hasTarget && (
        <div className="node-bar">
          <div style={{ width: `${progress(skill)}%` }} />
        </div>
      )}
      <Collapse open={open}>
        <div className="node-body">
          {showSpec && (
            <div className="spec">
              <label className="spec-field">
                <i>B</i>
                {readOnly ? (
                  <span className={skill.note ? '' : 'muted'}>{skill.note || '—'}</span>
                ) : (
                  <TextField
                    placeholder={t.tree.behavior}
                    aria-label={t.tree.behavior}
                    value={skill.note}
                    onCommit={(note) => actions.setNote(skill.id, note)}
                  />
                )}
              </label>
              <label className="spec-field goal">
                <i>M</i>
                {readOnly ? (
                  <span className={hasTarget ? '' : 'muted'}>{hasTarget ? skill.target : '—'}</span>
                ) : (
                  <TextField
                    type="number"
                    min="0"
                    placeholder={t.tree.goal}
                    aria-label={t.tree.goal}
                    value={skill.target ? String(skill.target) : ''}
                    onCommit={(target) => actions.setTarget(skill.id, Number(target))}
                  />
                )}
              </label>
            </div>
          )}
          {skill.kids.map((kid) => (
            <SkillNode
              key={kid.id}
              skill={kid}
              depth={depth + 1}
              index={0}
              readOnly={readOnly}
              actions={actions}
            />
          ))}
          {skill.reps.map((rep) => (
            <RepRow key={rep.id} skill={skill} rep={rep} readOnly={readOnly} actions={actions} />
          ))}
          {!readOnly && <AddRow skill={skill} actions={actions} />}
        </div>
      </Collapse>
    </div>
  )
}
