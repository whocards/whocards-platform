import type {BottomSheetProps} from '@expo/ui'
import {colors} from '@whocards/tokens'

/** Makes a native sheet follow the app's Theme, which the OS never hears about (color-scheme.ts). */
export const sheetTheme = (isDark: boolean): Pick<BottomSheetProps, 'containerColor'> => ({
  containerColor: isDark ? colors.dark : colors.white,
})

/** Material's drag handle already spaces the title, and the rows want room above the navigation bar. */
export const SHEET_PADDING = {top: '', bottom: 'pb-4'}

/** The grey pill a sheet's inline value sits on (the Daily question time, the Second language). */
export const PILL = 'bg-gray-lighter dark:bg-white/10 rounded-full'

/** Row dividers: `white/10` over `colors.dark`, made opaque, since Android draws an alpha border 2dp thick after a Theme switch. */
export const SHEET_DIVIDER = 'border-gray-lighter dark:border-[#3b3946]'
