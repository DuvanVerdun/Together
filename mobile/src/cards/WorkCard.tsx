import { useState } from 'react'
import { View } from 'react-native'
import { formatDuration } from '@shared/time'
import type { WorkLink } from '@shared/work'
import { ApiError } from '../api'
import { usePrefs } from '../prefs'
import { Field, Primary, Tap, Text } from '../ui'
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
    if (link === undefined) return <Note>{t.loading}</Note>
    if (!readOnly && (link === null || link.status === 'rejected')) {
      return <KeyForm expired={link !== null} onLink={onLink} />
    }
    if (link === null) return <Note>{t.work.notLinked}</Note>
    return <Linked minutes={minutes} link={link} readOnly={readOnly} onUnlink={onUnlink} />
  }

  return (
    <Card habit="work" done={minutes > 0}>
      {content()}
    </Card>
  )
}

function Note({ children, error }: { children: string; error?: boolean }) {
  return (
    <Text size={13} tone={error ? 'error' : 'muted'} align="center">
      {children}
    </Text>
  )
}

function KeyForm({ expired, onLink }: { expired: boolean; onLink: Props['onLink'] }) {
  const { t } = usePrefs()
  const [key, setKey] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<'wrongKey' | 'noAnswer' | null>(null)

  async function submit() {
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
    <View style={{ gap: 12 }}>
      <Note error={problem !== null && !checking}>
        {checking ? t.work.slow : t.work[problem ?? 'invite']}
      </Note>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Field
          style={{ flex: 1 }}
          accessibilityLabel={t.work.key}
          placeholder={t.work.key}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          value={key}
          onChangeText={setKey}
          onSubmitEditing={submit}
        />
        <Primary
          label={checking ? t.work.checking : t.work.link}
          disabled={checking || !key.trim()}
          onPress={submit}
          style={{ minHeight: 46 }}
        />
      </View>
    </View>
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
    <View style={{ alignItems: 'center', gap: 8 }}>
      <Text size={48} weight={700} style={{ lineHeight: 55 }}>
        {formatDuration(minutes)}
      </Text>
      <Note>{t.work.linked(link.username)}</Note>
      {problem && <Note error>{problem}</Note>}
      {!readOnly && (
        <Tap
          accessibilityRole="button"
          onPress={() => {
            setFailed(false)
            onUnlink().catch(() => setFailed(true))
          }}
          style={{ minHeight: 32, justifyContent: 'center', paddingHorizontal: 14 }}
        >
          <Text size={12} tone="muted">
            {t.work.unlink}
          </Text>
        </Tap>
      )}
    </View>
  )
}
