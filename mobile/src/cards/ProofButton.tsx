import { useState } from 'react'
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native'
import { pickImage, type Picked } from '../image'
import { GhostIcon, Tap, Text } from '../ui'
import { usePrefs } from '../prefs'

interface Props {
  /** Image address when a screenshot exists. */
  src: string | null
  readOnly: boolean
  onAdd: (image: Picked) => void
  onRemove: () => void
}

/** Paperclip to attach a screenshot, or the picture to look at it. */
export function ProofButton({ src, readOnly, onAdd, onRemove }: Props) {
  const { t } = usePrefs()
  const [open, setOpen] = useState(false)

  if (!src) {
    if (readOnly) return null
    return (
      <GhostIcon
        icon="clip"
        label={t.addProof}
        onPress={async () => {
          const picked = await pickImage()
          if (picked) onAdd(picked)
        }}
      />
    )
  }

  const action = (label: string, onPress: () => void) => (
    <Tap
      accessibilityRole="button"
      onPress={onPress}
      style={{ minHeight: 42, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.14)' }}
    >
      <Text weight={500} style={{ color: '#fff' }}>
        {label}
      </Text>
    </Tap>
  )

  return (
    <>
      <GhostIcon icon="image" label={t.viewProof} active onPress={() => setOpen(true)} />
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityLabel={t.close}
          onPress={() => setOpen(false)}
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.85)', padding: 20, gap: 12, justifyContent: 'center' }]}
        >
          <Image
            source={{ uri: src }}
            accessibilityLabel={t.viewProof}
            resizeMode="contain"
            style={{ flex: 1, borderRadius: 12 }}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
            {!readOnly &&
              action(t.removeProof, () => {
                setOpen(false)
                onRemove()
              })}
            {action(t.close, () => setOpen(false))}
          </View>
        </Pressable>
      </Modal>
    </>
  )
}
