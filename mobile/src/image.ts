import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { PROOF_MAX_BYTES } from '@shared/day'

const MAX_SIDE = 1600
export const PROOF_MIME = 'image/webp'

export interface Picked {
  uri: string
  width: number
  height: number
}

/** Opens the gallery. Returns nothing if the person backs out. */
export async function pickImage(): Promise<Picked | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
  const asset = result.canceled ? null : result.assets[0]
  return asset ? { uri: asset.uri, width: asset.width, height: asset.height } : null
}

/** Shrinks a screenshot so uploads are fast and storage stays tiny. */
export async function compressImage({ uri, width, height }: Picked): Promise<Blob> {
  const context = ImageManipulator.manipulate(uri)
  if (Math.max(width, height) > MAX_SIDE) {
    context.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE })
  }
  const image = await context.renderAsync()

  for (const quality of [0.8, 0.6, 0.4]) {
    const saved = await image.saveAsync({ format: SaveFormat.WEBP, compress: quality })
    const blob = await (await fetch(saved.uri)).blob()
    if (blob.size <= PROOF_MAX_BYTES) return blob
  }
  throw new Error('Image is too large')
}
