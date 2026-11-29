import type {BottomSheetProps} from '@expo/ui'
import {ignoreSafeArea, preferredColorScheme} from '@expo/ui/swift-ui/modifiers'
import {colors} from '@whocards/tokens'

import {IS_IPHONE_DUO} from '@/lib/iphone-duo'

/**
 * Makes a native sheet follow the app's Theme, which the OS never hears about (color-scheme.ts).
 * Opaque, like Android's: the default glass let the play screen's corner "?" show through.
 * On iPhone Duo the rows also ignore the sheet's safe area: its status column and home-indicator gap.
 */
export const sheetTheme = (
  isDark: boolean
): Pick<BottomSheetProps, 'containerColor' | 'modifiers'> => ({
  containerColor: isDark ? colors.dark : colors.white,
  modifiers: [
    preferredColorScheme(isDark ? 'dark' : 'light'),
    ...(IS_IPHONE_DUO ? [ignoreSafeArea({edges: 'all'})] : []),
  ],
})

/** The grabber floats over the content and the sheet keeps clear of the home indicator itself (iPhone Duo aside). */
export const SHEET_PADDING = {top: 'pt-6', bottom: ''}
