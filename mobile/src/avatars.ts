import type { ImageSourcePropType } from 'react-native'

/** The picture of each pal, by user id. */
export const AVATARS: Record<string, ImageSourcePropType> = {
  pal1: require('../../src/shared/avatars/duvanos.jpg'),
  pal2: require('../../src/shared/avatars/rulitos.jpg'),
}
