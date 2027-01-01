import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { JOURNAL_ITEM_MAX_LENGTH, JOURNAL_MAX_ITEMS, type Journal } from '../../shared/day'
import { cleanEntries } from '../../shared/journal'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import './cards.css'

/** A pause in typing this long saves what is written, so nothing waits for a tap elsewhere. */
const SAVE_AFTER_MS = 700
const TIDY_AFTER_MS = 250

interface Props {
  kind: Journal
  entries: string[]
  /** Your partner's list, or a day that is over. */
  readOnly: boolean
  /** The day is over: an empty list says nothing was written. */
  past: boolean
  onChange: (entries: string[]) => void
}

const same = (a: string[], b: string[]) =>
  a.length === b.length && a.every((item, i) => item === b[i])
const start = (entries: string[]) => (entries.length ? entries : [''])

/** One list of short entries for the day: it always has a line to write on, and grows as you add. */
export function JournalCard({ kind, entries, readOnly, past, onChange }: Props) {
  const { t } = usePrefs()
  const [rows, setRows] = useState(() => start(entries))
  const [focusAt, setFocusAt] = useState<number | null>(null)
  const fields = useRef<(HTMLTextAreaElement | null)[]>([])
  const editing = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** What the screen shows right now, for the handlers that run later. */
  const latest = useRef({ rows, entries, onChange })
  latest.current = { rows, entries, onChange }

  const written = cleanEntries(rows)
  const title = t.entries.title[kind]

  /** Saves the cleaned list, but only if it differs from what is saved. */
  function save(list: string[]) {
    clearTimeout(timer.current)
    const next = cleanEntries(list)
    if (!same(next, latest.current.entries)) latest.current.onChange(next)
  }

  // Follow the saved list when it changes somewhere else, but never while you are typing.
  useEffect(() => {
    if (!editing.current && !same(cleanEntries(latest.current.rows), entries))
      setRows(start(entries))
  }, [entries])

  useEffect(() => {
    if (focusAt === null) return
    fields.current[focusAt]?.focus()
    setFocusAt(null)
  }, [focusAt])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        save(latest.current.rows)
        editing.current = false
      }
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      clearTimeout(timer.current)
    }
  }, [])

  function write(index: number, text: string) {
    const next = rows.map((row, at) => (at === index ? text.replace(/\n+/g, ' ') : row))
    setRows(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => save(next), SAVE_AFTER_MS)
  }

  function addAfter(index: number) {
    if (rows.length >= JOURNAL_MAX_ITEMS) return
    setRows([...rows.slice(0, index + 1), '', ...rows.slice(index + 1)])
    setFocusAt(index + 1)
  }

  function remove(index: number) {
    const next = rows.filter((_, at) => at !== index)
    setRows(start(next))
    save(next)
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>, index: number) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (!rows[index]!.trim()) return event.currentTarget.blur()
    save(rows)
    addAfter(index)
  }

  function onBlur(event: FocusEvent<HTMLElement>) {
    if (event.currentTarget.contains(event.relatedTarget)) return
    editing.current = false
    save(rows)
    // Tidy up (drop empty lines) a moment later, so a tap on Remove or Add still lands.
    setTimeout(() => {
      if (!editing.current) setRows(start(cleanEntries(latest.current.rows)))
    }, TIDY_AFTER_MS)
  }

  return (
    <section
      className="card journal"
      data-journal={kind}
      data-done={written.length > 0}
      aria-label={title}
      onFocus={() => (editing.current = true)}
      onBlur={onBlur}
    >
      <header>
        <span className="badge">
          <Icon name={kind === 'wins' ? 'wins' : 'heart'} />
        </span>
        <h2>{title}</h2>
        <span className="tally" role="img" aria-label={t.entries.count[kind](written.length)}>
          {written.length}
        </span>
      </header>

      {readOnly ? (
        written.length === 0 ? (
          <p className="muted entries-none">{past ? t.entries.nonePast : t.entries.none}</p>
        ) : (
          <ul className="entries" aria-label={title}>
            {written.map((text, index) => (
              <li key={index}>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
          <ul className="entries" aria-label={title}>
            {rows.map((text, index) => (
              <li key={index} data-blank={!text.trim()}>
                <textarea
                  ref={(element) => {
                    fields.current[index] = element
                  }}
                  rows={1}
                  maxLength={JOURNAL_ITEM_MAX_LENGTH}
                  aria-label={title}
                  placeholder={t.entries.hints[kind]}
                  enterKeyHint="next"
                  value={text}
                  onChange={(event) => write(index, event.target.value)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                />
                {text.trim() && (
                  <button
                    className="ghost-icon"
                    aria-label={t.entries.remove(text.trim())}
                    onClick={() => remove(index)}
                  >
                    <Icon name="close" size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {rows.length < JOURNAL_MAX_ITEMS && (
            <button className="add-entry" onClick={() => addAfter(rows.length - 1)}>
              <Icon name="plus" size={18} />
              {t.entries.add}
            </button>
          )}
        </>
      )}
    </section>
  )
}
