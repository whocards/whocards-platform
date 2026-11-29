import {useSafeAreaInsets} from 'react-native-safe-area-context'

const MIN_TOP = 16

/** Safe-area insets for the Play stage. iPhone Duo panels report no top inset, so the Card keeps a gap from the edge. */
export const usePlayInsets = () => {
  const insets = useSafeAreaInsets()
  return {...insets, top: Math.max(insets.top, MIN_TOP)}
}
