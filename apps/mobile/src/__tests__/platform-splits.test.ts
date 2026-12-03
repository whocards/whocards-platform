import {existsSync, globSync, readFileSync} from 'node:fs'
import {join} from 'node:path'

import type * as SheetTheme from '@/lib/sheet-theme'
import type * as SheetThemeIos from '@/lib/sheet-theme.ios'

// Metro loads `x.ios.ts` on iOS, but TS types every caller against `x.ts`: a key only there is undefined on the device.
type SameKeys<Shared, Platform extends Record<keyof Shared, unknown>> = [Shared, Platform]
type _Splits = [SameKeys<typeof SheetTheme, typeof SheetThemeIos>]

test('every platform file with a shared sibling is imported above for a SameKeys line', () => {
  const src = join(__dirname, '..')
  const self = readFileSync(__filename, 'utf8')
  const unchecked = globSync('**/*.{ios,android,native,web}.{ts,tsx}', {cwd: src})
    .map((file) => file.replace(/\.tsx?$/, ''))
    .filter((platform) => {
      const shared = platform.replace(/\.(ios|android|native|web)$/, '')
      return ['.ts', '.tsx'].some((ext) => existsSync(join(src, shared + ext)))
    })
    .filter((platform) => !self.includes(`from '@/${platform}'`))
  expect(unchecked).toEqual([])
})
