import {join} from 'node:path'

import {test} from '@e2e-dev/mobile'
import {pool} from '@whocards/decks/pool'
import type {Locator, Screen} from 'e2e'
import {expect} from 'e2e'

import {screenshot} from '../scripts/devices.mjs'
import type {Language} from './support'
import {
  button,
  chooseSecondLanguage,
  closeSettings,
  launchClean,
  openQuestion,
  row,
  pickLanguage,
  revealControls,
  t,
  tapUntil,
} from './support'

// Closest-mixture second language per store language; English where the app has no closer one.
const PAIR_LANGUAGE: Record<Language, Language> = {
  da: 'en',
  de: 'en',
  en: 'es',
  es: 'en',
  fr: 'en',
  he: 'en',
  hu: 'en',
  jp: 'en',
  pl: 'en',
  pt: 'es',
  'pt-br': 'es',
  ro: 'en',
  sr: 'en',
  zh: 'en',
}

// Curated Pool IDs:
// 59: "Who in your friend or family circle would you like to know better? Why?"
// 11: "How do you like to be loved?" (short, warm — bilingual EN + ES)
// 12: "What was your last moment of pure joy?" (crisp, uplifting in mirrored Tabletop)
// 56: "How were you as a teenager?" (playful, inviting in Share "Ask someone")
const Q_KNOW_BETTER = 59
const Q_BILINGUAL = 11
const Q_TABLETOP = 12
const Q_SHARE = 56

// `pnpm -F mobile screenshots` runs this with STORE_DIR set; STORE_LANG="es pt-br …" shoots each set into STORE_DIR/<lang>.
const STORE_LANGS = process.env.STORE_LANG?.trim()
  ? process.env.STORE_LANG.trim().split(/\s+/)
  : undefined

const isLanguage = (value: string | undefined): value is Language =>
  value !== undefined && Object.hasOwn(PAIR_LANGUAGE, value)

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Android's openQuestion doesn't wait for the Card, so a cold launch could shoot the loading screen.
const expectQuestion = (screen: Screen, q: number, lang: Language, timeout = 10_000) =>
  expect(
    screen
      .getByText(
        // The Card puts a word joiner after "/" (joinAfterSlash).
        new RegExp(escapeRegExp(pool[String(q)][lang].split('\n')[0]).replaceAll('/', '/\u2060?'))
      )
      .first()
  ).toBeVisible({timeout})

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** In Card view, opens the bottom toolbar with a tap on the table below the Card. */
async function showCardBar(screen: Screen) {
  const exit = button(screen, t('a11y.exitDeck'))
  if (
    await exit.waitFor({state: 'visible', timeout: 300}).then(
      () => true,
      () => false
    )
  )
    return
  // The folded iPhone Duo's Card reaches almost to the top, so the free table is at the bottom.
  const stage = await screen.getByTestId('pick-stage').boundingBox()
  if (!stage) throw new Error('e2e: Card view has no stage')
  await screen.tapAt({x: stage.x + stage.width / 2, y: stage.y + stage.height * 0.92})
  await expect(exit).toBeVisible({timeout: 3_000})
}

/** Taps a player toolbar button until `until` shows; the toolbar hides 3 s after it shows, so each try brings it back first. */
async function tapInBar(screen: Screen, show: () => Promise<void>, name: string, until: Locator) {
  for (let tries = 3; tries > 0; tries--) {
    await show()
    await button(screen, name)
      .tap()
      .catch(() => {})
    if (
      await until.waitFor({timeout: 3_000}).then(
        () => true,
        () => false
      )
    )
      return
  }
  await expect(until).toBeVisible()
}

/** From the player in Card view, changes Settings in one visit to the sheet and closes it. */
async function playerSettings(
  screen: Screen,
  {
    theme,
    tabletop,
    secondLanguage,
  }: {theme?: 'light' | 'system'; tabletop?: boolean; secondLanguage?: Language}
) {
  await tapInBar(
    screen,
    () => showCardBar(screen),
    t('a11y.openSettings'),
    button(screen, t('settings.gameplay'))
  )
  if (theme) {
    await pause(500)
    const label = t(theme === 'light' ? 'settings.themeLight' : 'settings.themeSystem')
    await button(screen, `${t('settings.theme')}: ${label}`).tap()
    await pause(400)
  }
  await tapUntil(button(screen, t('settings.gameplay')), row(screen, t('settings.secondLanguage')))
  // A toggle: true flips Tabletop on or off.
  if (tabletop) await screen.getByRole('switch', t('settings.tabletop')).tap()
  if (secondLanguage) await chooseSecondLanguage(screen, secondLanguage)
  await button(screen, t('settings.backToSettings')).tap()
  await closeSettings(screen)
}

for (const lang of STORE_LANGS ?? ['en']) {
  test(`Store listing frames (${lang})`, {tags: ['screenshots']}, async (fixtures) => {
    const {E2E_DEVICE, STORE_DIR} = process.env
    if (!E2E_DEVICE || !STORE_DIR) throw new Error('e2e: run through `pnpm -F mobile screenshots`')
    if (!isLanguage(lang)) throw new Error(`e2e: STORE_LANG "${lang}" is not an app language`)
    const dir = STORE_LANGS ? join(STORE_DIR, lang) : STORE_DIR
    const shoot = (name: string) => screenshot(E2E_DEVICE, join(dir, `${name}.png`))
    const {screen} = fixtures
    const hidden = () =>
      expect(button(screen, t('a11y.nextQuestion'))).toBeHidden({timeout: 10_000})

    // One clean launch per language; each frame after the first only adds to the last one's settings.
    await launchClean(fixtures)
    const launched = Date.now()
    if (lang !== 'en') await pickLanguage(screen, lang)
    // The app counts an open 2 s in and asks on the second, so this launch must count for only the first link to bring the prompt.
    await pause(Math.max(0, launched + 2_500 - Date.now()))

    // 01-card: Card view with q=59 ("know better") and the bottom toolbar open.
    await openQuestion(fixtures, Q_KNOW_BETTER, {view: 'card'})
    await expectQuestion(screen, Q_KNOW_BETTER, lang)
    await showCardBar(screen)
    await pause(400)
    shoot('01-card')

    // 04-share: Share sheet open with "Ask someone" expanded (placeholder shown, keyboard closed).
    await openQuestion(fixtures, Q_SHARE, {asks: false})
    await expectQuestion(screen, Q_SHARE, lang)
    await tapInBar(
      screen,
      () => revealControls(screen),
      t('a11y.shareQuestion'),
      button(screen, t('share.ask'))
    )
    await button(screen, t('share.ask')).tap()
    await expect(screen.getByLabel(t('share.namePlaceholder'))).toBeVisible({timeout: 5_000})
    await pause(500)
    shoot('04-share')

    // 03-tabletop: Light mode, Full view, one language, controls hidden; before 02, as iOS hides the Second language X from e2e.
    await openQuestion(fixtures, Q_TABLETOP, {view: 'card', asks: false})
    await expectQuestion(screen, Q_TABLETOP, lang)
    await playerSettings(screen, {theme: 'light', tabletop: true})
    await openQuestion(fixtures, Q_TABLETOP, {asks: false})
    await expectQuestion(screen, Q_TABLETOP, lang)
    await hidden()
    shoot('03-tabletop')

    // 02-bilingual: Card view in the device's theme with the closest-mixture language pair, Tabletop off, controls hidden.
    await openQuestion(fixtures, Q_BILINGUAL, {view: 'card', asks: false})
    await expectQuestion(screen, Q_BILINGUAL, lang)
    // The Card takes the pair a moment after the sheet closes; a pick the menu dropped gets one more try.
    const pair = () => expectQuestion(screen, Q_BILINGUAL, PAIR_LANGUAGE[lang], 3_000)
    await playerSettings(screen, {
      theme: 'system',
      tabletop: true,
      secondLanguage: PAIR_LANGUAGE[lang],
    })
    if (
      !(await pair().then(
        () => true,
        () => false
      ))
    ) {
      await playerSettings(screen, {secondLanguage: PAIR_LANGUAGE[lang]})
      await pair()
    }
    await hidden()
    shoot('02-bilingual')
  })
}
