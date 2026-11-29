import type {BottomSheetProps} from '@expo/ui'
import {ignoreSafeArea, preferredColorScheme} from '@expo/ui/swift-ui/modifiers'

/**
 * Makes a native sheet follow the app's Theme, which the OS never hears about (color-scheme.ts).
 * Rows ignore the sheet's safe area (a folded iPhone Duo's status column, the home indicator) and set their own gaps.
 */
export const sheetTheme = (isDark: boolean): Pick<BottomSheetProps, 'modifiers'> => ({
  modifiers: [preferredColorScheme(isDark ? 'dark' : 'light'), ignoreSafeArea({edges: 'all'})],
})

/** The grabber floats over the content; the last row ends the sheet. */
export const SHEET_PADDING = {top: 'pt-6', bottom: ''}
