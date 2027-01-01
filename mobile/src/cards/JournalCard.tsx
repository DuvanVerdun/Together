import { useCallback, useEffect, useRef, useState } from 'react'
import { View, type TextInputInstance } from 'react-native'
import { JOURNAL_ITEM_MAX_LENGTH, JOURNAL_MAX_ITEMS, type Journal } from '@shared/day'
import { cleanEntries } from '@shared/journal'
import { useBlurOnLeave } from '../hooks'
import { usePrefs } from '../prefs'
import { Field, GhostIcon, Tap, Text } from '../ui'
import { Icon } from '../Icon'
import { Card } from './Card'

/** A pause in typing this long saves what is written, so nothing waits for you to leave the box. */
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
  const { t, theme } = usePrefs()
  const [rows, setRows] = useState(() => start(entries))
  const fields = useRef<(TextInputInstance | null)[]>([])
  const [focusAt, setFocusAt] = useState<number | null>(null)
  /** How many lines of this card have the cursor: more than zero means you are still writing. */
  const focused = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const tidy = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** What the screen shows right now, for the handlers that run later. */
  const latest = useRef({ rows, entries, onChange })
  latest.current = { rows, entries, onChange }

  const written = cleanEntries(rows)
  const title = t.entries.title[kind]

  /** Saves the cleaned list, but only if it differs from what is saved. */
  const save = useCallback((list: string[]) => {
    clearTimeout(timer.current)
    const next = cleanEntries(list)
    if (!same(next, latest.current.entries)) latest.current.onChange(next)
  }, [])

  // Follow the saved list when it changes somewhere else, but never while you are typing.
  useEffect(() => {
    if (focused.current === 0 && !same(cleanEntries(latest.current.rows), entries))
      setRows(start(entries))
  }, [entries])

  useEffect(() => {
    if (focusAt === null) return
    fields.current[focusAt]?.focus()
    setFocusAt(null)
  }, [focusAt])

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      clearTimeout(tidy.current)
    },
    [],
  )

  useBlurOnLeave(
    useCallback(() => {
      fields.current.forEach((field) => field?.blur())
      save(latest.current.rows)
    }, [save]),
  )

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

  function submit(index: number) {
    if (!rows[index]!.trim()) return fields.current[index]?.blur()
    save(rows)
    addAfter(index)
  }

  function onBlur() {
    focused.current = Math.max(0, focused.current - 1)
    save(latest.current.rows)
    clearTimeout(tidy.current)
    // Drop empty lines a moment later, unless the cursor went to another line of this card.
    tidy.current = setTimeout(() => {
      if (focused.current === 0) setRows(start(cleanEntries(latest.current.rows)))
    }, TIDY_AFTER_MS)
  }

  return (
    <Card
      habit={kind}
      done={written.length > 0}
      value={
        <Text
          accessibilityLabel={t.entries.count[kind](written.length)}
          size={20}
          display
          tone={written.length > 0 ? 'accent' : 'muted'}
          style={{ minWidth: 24, textAlign: 'right' }}
        >
          {String(written.length)}
        </Text>
      }
    >
      {readOnly ? (
        written.length === 0 ? (
          <Text tone="muted" style={{ paddingHorizontal: 4 }}>
            {past ? t.entries.nonePast : t.entries.none}
          </Text>
        ) : (
          <View accessibilityLabel={title} style={{ gap: 10, paddingHorizontal: 4 }}>
            {written.map((text, index) => (
              <View key={index} style={{ flexDirection: 'row', gap: 10 }}>
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    marginTop: 10,
                    backgroundColor: theme.accent,
                  }}
                />
                <Text size={17} style={{ flex: 1, lineHeight: 24 }}>
                  {text}
                </Text>
              </View>
            ))}
          </View>
        )
      ) : (
        <>
          {rows.map((text, index) => (
            <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Field
                ref={(field) => {
                  fields.current[index] = field
                }}
                multiline
                submitBehavior="submit"
                returnKeyType="next"
                maxLength={JOURNAL_ITEM_MAX_LENGTH}
                accessibilityLabel={title}
                placeholder={t.entries.hints[kind]}
                value={text}
                onChangeText={(value) => write(index, value)}
                onSubmitEditing={() => submit(index)}
                onFocus={() => (focused.current += 1)}
                onBlur={onBlur}
                style={{
                  flex: 1,
                  minHeight: 46,
                  paddingVertical: 10,
                  fontSize: 17,
                  lineHeight: 24,
                  textAlignVertical: 'center',
                  backgroundColor: text.trim() ? 'transparent' : theme.sunken,
                }}
              />
              {text.trim() !== '' && (
                <GhostIcon
                  icon="close"
                  label={t.entries.remove(text.trim())}
                  size={16}
                  onPress={() => remove(index)}
                />
              )}
            </View>
          ))}
          {rows.length < JOURNAL_MAX_ITEMS && (
            <Tap
              accessibilityRole="button"
              accessibilityLabel={t.entries.add}
              onPress={() => addAfter(rows.length - 1)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                minHeight: 40,
                paddingHorizontal: 4,
              }}
            >
              <Icon name="plus" size={18} color={theme.accent} />
              <Text weight={500} tone="accent">
                {t.entries.add}
              </Text>
            </Tap>
          )}
        </>
      )}
    </Card>
  )
}
