// Work time fills itself in: paste your ExecutionOS key once.
import { useState, type FormEvent } from 'react'
import { formatDuration } from '../../shared/time'
import type { WorkLink } from '../../shared/work'
import { ApiError } from '../api'
import { usePrefs } from '../prefs'
import { Card } from './Card'

interface Props {
  minutes: number
  /** Undefined while loading, null when not linked. */
  link: WorkLink | null | undefined
  /** Looking at your partner's card. */
  readOnly: boolean
  onLink: (key: string) => Promise<void>
  onUnlink: () => Promise<void>
}

export function WorkCard({ minutes, link, readOnly, onLink, onUnlink }: Props) {
  const { t } = usePrefs()

  function content() {
    if (link === undefined) return <p className="work-note">{t.loading}</p>
    // Your own card asks for a key until you have one that works.
    if (!readOnly && (link === null || link.status === 'rejected')) {
      return <KeyForm expired={link !== null} onLink={onLink} />
    }
    if (link === null) return <p className="work-note">{t.work.notLinked}</p>
    return <Linked minutes={minutes} link={link} readOnly={readOnly} onUnlink={onUnlink} />
  }

  return (
    <Card habit="work" done={minutes > 0} readOnly={readOnly}>
      {content()}
    </Card>
  )
}

function KeyForm({ expired, onLink }: { expired: boolean; onLink: Props['onLink'] }) {
  const { t } = usePrefs()
  const [key, setKey] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<'wrongKey' | 'noAnswer' | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setChecking(true)
    setError(null)
    try {
      await onLink(key.trim())
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status === 422 ? 'wrongKey' : 'noAnswer')
    }
    setChecking(false)
  }

  const problem = error ?? (expired ? 'expired' : null)

  return (
    <form className="work-link" onSubmit={submit}>
      <p className={problem && !checking ? 'work-note error' : 'work-note'} aria-live="polite">
        {checking ? t.work.slow : t.work[problem ?? 'invite']}
      </p>
      <div className="key-row">
        <input
          className="field"
          aria-label={t.work.key}
          placeholder={t.work.key}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <button className="primary" disabled={checking || !key.trim()}>
          {checking ? t.work.checking : t.work.link}
        </button>
      </div>
    </form>
  )
}

type LinkedProps = Pick<Props, 'minutes' | 'readOnly' | 'onUnlink'> & { link: WorkLink }

function Linked({ minutes, link, readOnly, onUnlink }: LinkedProps) {
  const { t } = usePrefs()
  const [failed, setFailed] = useState(false)
  const problem =
    link.status === 'rejected'
      ? t.work.partnerExpired
      : link.status === 'unreachable'
        ? t.work.stale
        : failed
          ? t.saveError
          : null

  return (
    <>
      <p className="work-time">{formatDuration(minutes)}</p>
      <p className="work-note">{t.work.linked(link.username)}</p>
      {problem && <p className="work-note error">{problem}</p>}
      {!readOnly && (
        <button
          className="unlink"
          onClick={() => {
            setFailed(false)
            onUnlink().catch(() => setFailed(true))
          }}
        >
          {t.work.unlink}
        </button>
      )}
    </>
  )
}
