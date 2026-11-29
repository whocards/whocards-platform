import type {ReactNode} from 'react'
import {createContext, useContext} from 'react'
import {useWindowDimensions} from 'react-native'
import {SafeAreaInsetsContext, useSafeAreaInsets} from 'react-native-safe-area-context'

const Stage = createContext({width: null as number | null, bleed: {left: 0, right: 0}})

/** The window's size, less the side safe area the Stack pads screens off. */
export const useStageDimensions = () => {
  const window = useWindowDimensions()
  const {width} = useContext(Stage)
  return {...window, width: width ?? window.width}
}

/** How far a screen's background reaches past its padding to the window's edges. */
export const useSideBleed = () => useContext(Stage).bleed

/** The Stack pads screens off a side status column (folded iPhone Duo); inside, they see no side insets, so none pads twice. */
export const SideSafeArea = ({children}: {children: ReactNode}) => {
  const insets = useSafeAreaInsets()
  const {width} = useWindowDimensions()
  const stage = {
    width: width - insets.left - insets.right,
    bleed: {left: insets.left, right: insets.right},
  }
  return (
    <SafeAreaInsetsContext.Provider value={{...insets, left: 0, right: 0}}>
      <Stage.Provider value={stage}>{children}</Stage.Provider>
    </SafeAreaInsetsContext.Provider>
  )
}
