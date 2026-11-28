import {useSafeAreaInsets} from 'react-native-safe-area-context'

const MIN_TOP = 16

/**
 * Safe-area insets for the Play stage. iPhone Duo panels report no top inset, so the Card keeps a gap
 * from the edge, and only one side inset (the status bar column), so both sides take it to keep the Card centered.
 */
export const usePlayInsets = () => {
  const insets = useSafeAreaInsets()
  const side = Math.max(insets.left, insets.right)
  return {...insets, top: Math.max(insets.top, MIN_TOP), left: side, right: side}
}
