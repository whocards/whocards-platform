import type {BottomSheetProps} from '@expo/ui'
import {ignoreSafeArea, preferredColorScheme} from '@expo/ui/swift-ui/modifiers'

import {IS_IPHONE_DUO} from '@/lib/iphone-duo'

/**
 * Makes a native sheet follow the app's Theme, which the OS never hears about (color-scheme.ts).
 * On iPhone Duo the rows also ignore the sheet's safe area: its status column and home-indicator gap.
 */
export const sheetTheme = (isDark: boolean): Pick<BottomSheetProps, 'modifiers'> => ({
  modifiers: [
    preferredColorScheme(isDark ? 'dark' : 'light'),
    ...(IS_IPHONE_DUO ? [ignoreSafeArea({edges: 'all'})] : []),
  ],
})

/** The grabber floats over the content and the sheet keeps clear of the home indicator itself (iPhone Duo aside). */
export const SHEET_PADDING = {top: 'pt-6', bottom: ''}

/** Row dividers. */
export const SHEET_DIVIDER = 'border-gray-lighter dark:border-white/10'
