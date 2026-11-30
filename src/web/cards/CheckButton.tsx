import { Icon } from '../Icon'
import { usePrefs } from '../prefs'

interface Props {
  checked: boolean
  /** The question shown while unchecked. */
  question: string
  onChange: (checked: boolean) => void
}

/** One tap checks it, another tap takes the check back. */
export function CheckButton({ checked, question, onChange }: Props) {
  const { t } = usePrefs()
  return (
    <button className="chip check" aria-pressed={checked} onClick={() => onChange(!checked)}>
      {checked && <Icon name="check" size={18} />}
      {checked ? t.done : question}
    </button>
  )
}
