import type {BottomSheetProps} from '@expo/ui'
import {frame, preferredColorScheme, presentationSizing} from '@expo/ui/swift-ui/modifiers'

// About an iPhone sheet's width; a floating sheet (unfolded iPhone Duo, iPad) fits to it instead of spanning the screen.
const SHEET_WIDTH = 400

/** Makes a native sheet follow the app's Theme, which the OS never hears about (color-scheme.ts). */
export const sheetTheme = (isDark: boolean): Pick<BottomSheetProps, 'modifiers'> => ({
  modifiers: [
    preferredColorScheme(isDark ? 'dark' : 'light'),
    frame({idealWidth: SHEET_WIDTH}),
    presentationSizing('form', {fitted: {horizontal: true, vertical: true}}),
  ],
})

/** The grabber floats over the content and the sheet keeps clear of the home indicator itself. */
export const SHEET_PADDING = {top: 'pt-6', bottom: ''}
