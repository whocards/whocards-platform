import {join} from 'node:path'

import {test} from '@e2e-dev/mobile'
import {pool} from '@whocards/decks/pool'
import type {Screen} from 'e2e'
import {expect} from 'e2e'

import {screenshot} from '../scripts/devices.mjs'
import type {Language} from './support'
import {
  button,
  chooseSecondLanguage,
  launchClean,
  openQuestion,
  pickLanguage,
  pickTheme,
  pickView,
  revealControls,
  t,
  tapUntil,
  toggleTabletop,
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

// `pnpm -F mobile screenshots` runs this with STORE_DIR set; optional STORE_LANG localizes the set.
const shoot = (name: string) => {
  const {E2E_DEVICE, STORE_DIR} = process.env
  if (!E2E_DEVICE || !STORE_DIR) throw new Error('e2e: run through `pnpm -F mobile screenshots`')
  screenshot(E2E_DEVICE, join(STORE_DIR, `${name}.png`))
}

const isLanguage = (value: string | undefined): value is Language =>
  value !== undefined && Object.hasOwn(PAIR_LANGUAGE, value)

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Android's openQuestion doesn't wait for the Card, so a cold launch could shoot the loading screen.
const expectQuestion = (screen: Screen, q: number, lang: Language) =>
  expect(
    screen.getByText(new RegExp(escapeRegExp(pool[String(q)][lang].split('\n')[0]))).first()
  ).toBeVisible({timeout: 10_000})

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// A deep link always opens Full view, so Card view (and a second language) is picked in the player after it.
async function switchToCardView(screen: Screen, secondLanguage?: Language) {
  await revealControls(screen)
  await tapUntil(button(screen, t('a11y.openSettings')), button(screen, t('settings.gameplay')))
  const cardSegment = button(screen, `${t('settings.view')}: ${t('settings.viewCard')}`)
  await tapUntil(button(screen, t('settings.gameplay')), cardSegment)
  await cardSegment.tap()
  if (secondLanguage) await chooseSecondLanguage(screen, secondLanguage)
  await button(screen, t('settings.backToSettings')).tap()
  await screen.tapAt({x: 40, y: 120})
  await pause(800)
}

test('Store listing frames', {tags: ['screenshots']}, async (fixtures) => {
  const {screen} = fixtures
  const lang: Language = isLanguage(process.env.STORE_LANG) ? process.env.STORE_LANG : 'en'
  const pairLang = PAIR_LANGUAGE[lang]

  // 01-card: Card view with q=59 ("know better") and the bottom toolbar open.
  await launchClean(fixtures)
  if (lang !== 'en') await pickLanguage(screen, lang)
  await openQuestion(fixtures, Q_KNOW_BETTER)
  await expectQuestion(screen, Q_KNOW_BETTER, lang)
  await switchToCardView(screen)
  // In Card view, tapping the table above the Card toggles the toolbar.
  const exitBtn = button(screen, t('a11y.exitDeck'))
  const barVisible = await exitBtn.waitFor({state: 'visible', timeout: 300}).then(
    () => true,
    () => false
  )
  if (!barVisible) {
    await screen.tapAt({x: 200, y: 120})
    await expect(exitBtn).toBeVisible({timeout: 3_000})
  }
  await pause(400)
  shoot('01-card')

  // 02-bilingual: Card view with the closest-mixture language pair, controls hidden.
  await launchClean(fixtures)
  if (lang !== 'en') await pickLanguage(screen, lang)
  await openQuestion(fixtures, Q_BILINGUAL)
  await expectQuestion(screen, Q_BILINGUAL, lang)
  await switchToCardView(screen, pairLang)
  await expect(button(screen, t('a11y.nextQuestion'))).toBeHidden({timeout: 10_000})
  shoot('02-bilingual')

  // 03-tabletop: Light mode, Full view (no card outline), short question, controls hidden.
  await launchClean(fixtures)
  if (lang !== 'en') await pickLanguage(screen, lang)
  await pickTheme(screen, 'Light')
  await pickView(screen, 'Full')
  await toggleTabletop(screen)
  await openQuestion(fixtures, Q_TABLETOP)
  await expectQuestion(screen, Q_TABLETOP, lang)
  await expect(button(screen, t('a11y.nextQuestion'))).toBeHidden({timeout: 10_000})
  shoot('03-tabletop')

  // 04-share: Share sheet open with "Ask someone" expanded (placeholder shown, keyboard closed).
  await launchClean(fixtures)
  if (lang !== 'en') await pickLanguage(screen, lang)
  await pickView(screen, 'Full')
  await openQuestion(fixtures, Q_SHARE)
  await expectQuestion(screen, Q_SHARE, lang)
  await revealControls(screen)
  await tapUntil(button(screen, t('a11y.shareQuestion')), button(screen, t('share.ask')))
  await button(screen, t('share.ask')).tap()
  const nameInput = screen.getByLabel(t('share.namePlaceholder'))
  await expect(nameInput).toBeVisible({timeout: 5_000})
  await pause(500)
  shoot('04-share')
})
