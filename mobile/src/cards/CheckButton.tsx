import type { StyleProp, ViewStyle } from 'react-native'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Chip, Text } from '../ui'

interface Props {
  checked: boolean
  /** The question shown while unchecked. */
  question: string
  locked?: boolean
  style?: StyleProp<ViewStyle>
  onChange: (checked: boolean) => void
}

/** One tap checks it, another tap takes the check back. */
export function CheckButton({ checked, question, locked, style, onChange }: Props) {
  const { t, theme } = usePrefs()
  const text = checked ? t.done : question
  return (
    <Chip
      on={checked}
      locked={locked}
      label={text}
      style={style}
      onPress={() => onChange(!checked)}
    >
      {checked && <Icon name="check" size={18} color={theme.accentInk} />}
      <Text weight={500} tone={checked ? 'ink' : 'text'}>
        {text}
      </Text>
    </Chip>
  )
}
