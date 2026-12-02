import React from 'react'
import {View} from 'react-native'
import {act, render, screen} from '@testing-library/react-native'
import {colors} from '@whocards/tokens'

import {resolvedStyle} from '@/test-utils/resolved-style'
import {setColorScheme} from '@/lib/color-scheme'

// jest resolves `@/lib/sheet-theme` to the iOS file; the dividers that matter here are Android's.
const {SHEET_DIVIDER} = jest.requireActual<{SHEET_DIVIDER: string}>('@/lib/sheet-theme.ts')

/** `fg` at `alpha` (0–255) laid over `bg`, as one opaque `#rrggbb`. */
const over = (fg: string, alpha: number, bg: string) =>
  '#' +
  [1, 3, 5]
    .map((i) => {
      const [f, b] = [fg, bg].map((hex) => Number.parseInt(hex.slice(i, i + 2), 16))
      return Math.round((f * alpha + b * (255 - alpha)) / 255)
        .toString(16)
        .padStart(2, '0')
    })
    .join('')

describe('Android sheet dividers', () => {
  it.each([
    ['light', colors.gray.lighter],
    // What `white/10` looked like on the dark sheet, without the alpha Android draws 2dp thick.
    ['dark', over(colors.white, 0x1a, colors.dark)],
  ] as const)('are opaque and unchanged in the %s Theme', async (scheme, expected) => {
    await act(() => setColorScheme(scheme))
    await render(<View testID="divider" className={`${SHEET_DIVIDER} border-b`} />)
    const {borderColor} = resolvedStyle(screen.getByTestId('divider'))
    expect(borderColor).toMatch(/^#[0-9a-f]{6}$/)
    expect(borderColor).toBe(expected)
  })
})
