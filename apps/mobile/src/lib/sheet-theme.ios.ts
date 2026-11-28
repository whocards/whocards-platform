import type {BottomSheetProps} from '@expo/ui'
import {ignoreSafeArea, preferredColorScheme} from '@expo/ui/swift-ui/modifiers'

/**
 * Makes a native sheet follow the app's Theme, which the OS never hears about (color-scheme.ts).
 * The rows keep their own side margins, so a folded iPhone Duo's camera-side inset doesn't push them off-center.
 */
export const sheetTheme = (isDark: boolean): Pick<BottomSheetProps, 'modifiers'> => ({
  modifiers: [
    preferredColorScheme(isDark ? 'dark' : 'light'),
    ignoreSafeArea({edges: 'horizontal'}),
  ],
})

/** The grabber floats over the content and the sheet keeps clear of the home indicator itself. */
export const SHEET_PADDING = {top: 'pt-6', bottom: ''}
