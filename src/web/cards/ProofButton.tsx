// The optional screenshot: a small icon that never gets in the way.
import { useState } from 'react'
import { PROOF_TYPES } from '../../shared/day'
import { usePrefs } from '../prefs'

interface Props {
  /** Image address when a screenshot exists. */
  src: string | null
  readOnly: boolean
  onAdd: (file: File) => void
  onRemove: () => void
}

export function ProofButton({ src, readOnly, onAdd, onRemove }: Props) {
  const { t } = usePrefs()
  const [open, setOpen] = useState(false)

  if (!src) {
    if (readOnly) return null
    return (
      <label className="proof-button" title={t.addProof}>
        <span aria-hidden>📎</span>
        <input
          type="file"
          accept={PROOF_TYPES.join(',')}
          aria-label={t.addProof}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onAdd(file)
            e.target.value = ''
          }}
        />
      </label>
    )
  }

  return (
    <>
      <button
        className="proof-button"
        data-has="true"
        aria-label={t.viewProof}
        title={t.viewProof}
        onClick={() => setOpen(true)}
      >
        🖼️
      </button>
      {open && (
        <div className="overlay" role="dialog" aria-label={t.viewProof} onClick={() => setOpen(false)}>
          <img src={src} alt={t.viewProof} />
          <div className="controls">
            {!readOnly && (
              <button
                onClick={() => {
                  setOpen(false)
                  onRemove()
                }}
              >
                {t.removeProof}
              </button>
            )}
            <button autoFocus onClick={() => setOpen(false)}>
              {t.close}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
