import { useState, type FormEvent } from 'react'
import { linkProblem } from '../../client/api'
import type { Dictionary } from '../../client/i18n'
import { formatDuration } from '../../shared/time'
import type { WorkLink } from '../../shared/work'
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

/** Work time from ExecutionOS, linked once with a key. */
export function WorkCard({ minutes, link, readOnly, onLink, onUnlink }: Props) {
  const { t } = usePrefs()

  function content() {
    if (link === undefined) return <p className="work-note">{t.loading}</p>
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
  const [error, setError] = useState<ReturnType<typeof linkProblem> | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setChecking(true)
    setError(null)
    try {
      await onLink(key.trim())
    } catch (cause) {
      setError(linkProblem(cause))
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

/** Why the time shown may be old, or null if it is not. */
function linkState({ status }: WorkLink, t: Dictionary): string | null {
  if (status === 'rejected') return t.work.partnerExpired
  return status === 'unreachable' ? t.work.stale : null
}

type LinkedProps = Pick<Props, 'minutes' | 'readOnly' | 'onUnlink'> & { link: WorkLink }

function Linked({ minutes, link, readOnly, onUnlink }: LinkedProps) {
  const { t } = usePrefs()
  const [failed, setFailed] = useState(false)
  const problem = failed ? t.saveError : linkState(link, t)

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
