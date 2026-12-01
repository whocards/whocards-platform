import {setColorScheme} from './color-scheme'
import {setUiLanguage} from './i18n'
import {setStoredLanguage, setStoredSecondaryLanguages} from './language-store'
import {setStoredTabletopMode} from './tabletop-store'
import {setStoredTheme} from './theme-store'

/** What a capture link asks of the player itself: an open Share sheet, a toolbar that stays up. */
export type Capture = {sheet?: 'share' | 'share-ask'; bar: boolean}

type Params = Record<string, string | string[] | undefined>

const one = (value: string | string[] | undefined) =>
  typeof value === 'string' ? value : undefined

/**
 * A store-screenshot frame's state off a play link (`lang`, `second`, `theme`, `tabletop`,
 * `sheet`, `bar`), written to the stores Settings writes; unknown values are ignored.
 * Only the play route calls it, and only in a capture build (`EXPO_PUBLIC_HIDE_STATUS_BAR`) or the
 * e2e gate's test build (`EXPO_PUBLIC_TEST_BUILD`).
 */
export async function applyCaptureLink(
  deckSlug: string,
  languages: string[],
  params: Params
): Promise<Capture> {
  const lang = one(params.lang)
  const primary = lang && languages.includes(lang) ? lang : undefined
  const second = one(params.second)
  const theme = one(params.theme)
  const tabletop = one(params.tabletop)
  const sheet = one(params.sheet)

  const writes: Promise<void>[] = []
  if (primary) writes.push(setStoredLanguage(deckSlug, primary))
  if (second === 'none') writes.push(setStoredSecondaryLanguages(deckSlug, []))
  else if (second && second !== primary && languages.includes(second)) {
    writes.push(setStoredSecondaryLanguages(deckSlug, [second]))
  }
  if (theme === 'light' || theme === 'dark') writes.push(setStoredTheme(theme))
  if (tabletop === '1' || tabletop === '0') writes.push(setStoredTabletopMode(tabletop === '1'))
  // Written first, so a launch-time read of the old values can't land after these.
  await Promise.all(writes).catch(() => {})
  if (primary) setUiLanguage(primary)
  if (theme === 'light' || theme === 'dark') setColorScheme(theme)

  return {
    sheet: sheet === 'share' || sheet === 'share-ask' ? sheet : undefined,
    bar: one(params.bar) === '1',
  }
}
