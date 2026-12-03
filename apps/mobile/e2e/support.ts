// What the flows share: a clean launch, deep links into the player, and the Settings sheet.
import type {Device} from '@e2e-dev/mobile'
import type {Locator, Screen, TestFixtures} from 'e2e'
import {expect} from 'e2e'

import da from '../src/i18n/da.json'
import de from '../src/i18n/de.json'
import en from '../src/i18n/en.json'
import es from '../src/i18n/es.json'
import fr from '../src/i18n/fr.json'
import he from '../src/i18n/he.json'
import hu from '../src/i18n/hu.json'
import jp from '../src/i18n/jp.json'
import pl from '../src/i18n/pl.json'
import pt from '../src/i18n/pt.json'
import ptbr from '../src/i18n/pt-br.json'
import ro from '../src/i18n/ro.json'
import sr from '../src/i18n/sr.json'
import zh from '../src/i18n/zh.json'
import {NATIVE_LANGUAGE_NAMES} from '../src/lib/language-names'
import {swipeAxis} from '../src/lib/swipe-direction'

export type Fixtures = Pick<TestFixtures, 'app' | 'platform' | 'screen'> & {device: Device}

const CATALOGS = {
  da,
  de,
  en,
  es,
  fr,
  he,
  hu,
  jp,
  pl,
  pt,
  'pt-br': ptbr,
  ro,
  sr,
  zh,
} satisfies Record<string, Partial<Record<keyof typeof en, string>>>
export type Language = keyof typeof CATALOGS
// The app follows the device (English in the simulators) until a flow picks a Language.
let uiLanguage: Language = 'en'

/** The app's words for `key` in the Language the flow last picked. */
export const t = (key: keyof typeof en) => CATALOGS[uiLanguage]?.[key] ?? en[key]

/** A Language as its picker lists it, in its own words. */
export const languageName = (language: Language) => NATIVE_LANGUAGE_NAMES[language] ?? language

// Deep links pin the Pool's natural order, so q=N is always the same question.
export const Q1 = /most interesting thing you have learned recently/
export const Q1_HE = /מה הדבר הכי מעניין שלמדת לאחרונה/
export const Q2 = /something that makes you feel small/
export const Q5 = /What do you fear most at the moment/

// iOS reads Play as a link, Android as a plain group; both carry its label.
export const play = (screen: Screen) => screen.getByLabel(t('home.play'), {exact: true})
export const button = (screen: Screen, name: string | RegExp) => screen.getByRole('button', name)
// The Settings sheet has no X, so its Language row tells that it is up (Danish Gameplay is "Spil", the landing's Play).
export const settingsSheet = (screen: Screen) => row(screen, t('settings.language'))

const settled = (step: Promise<unknown>) =>
  step.then(
    () => true,
    () => false
  )
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Taps `target` until `until` reaches `state`: a tap while a sheet or alert is still animating is dropped or refused. */
export async function tapUntil(
  target: Locator,
  until: Locator,
  state: 'visible' | 'hidden' = 'visible'
) {
  for (let tries = 3; tries > 0; tries--) {
    await settled(target.tap())
    if (await settled(until.waitFor({state, timeout: 3_000}))) return
  }
  await (state === 'visible' ? expect(until).toBeVisible() : expect(until).toBeHidden())
}

/** The app relaunched with no saved settings, on the landing. */
export async function launchClean({app, device, platform, screen}: Fixtures) {
  // A deep-link prompt a failed flow left up holds every launch after it.
  if (platform === 'ios') await settled(device.alert('dismiss'))
  await app.clearState()
  uiLanguage = 'en'
  await expect(play(screen)).toBeVisible({timeout: 60_000})
}

/** The app relaunched with its saved settings, on the landing. */
export async function relaunch({app, screen}: Fixtures) {
  await app.restart()
  await expect(play(screen)).toBeVisible({timeout: 60_000})
  await declineDailyQuestion(screen)
}

/** Answers "Not now" to "Get a daily question?", which the app asks 2 s into its second open. */
async function declineDailyQuestion(screen: Screen) {
  // Android's alert buttons are all caps ("NOT NOW").
  const notNow = button(screen, new RegExp(`^${t('prompt.notNow')}$`, 'i'))
  if (await settled(notNow.waitFor({timeout: 5_000}))) await tapUntil(notNow, notNow, 'hidden')
}

/**
 * Opens question `q` of the library deck by deep link, cold unless `warm`; `asks` waits out the daily-question prompt the app's second open brings.
 * `state` adds a capture build's frame params (`lang`, `second`, `theme`, ...); its `lang` is the app's words from then on.
 */
export async function openQuestion(
  fixtures: Fixtures,
  q: number,
  {
    warm = false,
    view = 'full',
    asks = !warm,
    state = {},
  }: {
    warm?: boolean
    view?: 'card' | 'full'
    asks?: boolean
    state?: Record<string, string> & {lang?: Language}
  } = {}
) {
  const {device, platform, screen} = fixtures
  if (!warm) await device.closeApp()
  await device.openLink(
    `mobile://play/library?${new URLSearchParams({q: String(q), view, ...state}).toString()}`
  )
  if (state.lang) uiLanguage = state.lang
  // iOS may ask "Open in “WhoCards”?" first, and until it's answered the app can't be read.
  const end = platform === 'ios' ? Date.now() + (warm ? 5_000 : 15_000) : 0
  while (Date.now() < end) {
    if (await settled(device.alert('accept'))) break
    if (!warm && (await settled(card(screen)))) break
    await pause(500)
  }
  if (asks) await declineDailyQuestion(screen)
}

/** Plays the deck from the landing. */
export const startPlay = (screen: Screen) => tapUntil(play(screen), play(screen), 'hidden')

/** The frame of the card's question: the largest text on screen (Android also lists the hidden controls' labels). */
async function card(screen: Screen) {
  const boxes = await Promise.all(
    (await screen.getByText(/\S/).all()).map((text) => text.boundingBox().catch(() => null))
  )
  const box = boxes.reduce((a, b) => (b && (!a || b.width * b.height > a.width * a.height) ? b : a))
  if (!box) throw new Error('e2e: no question on screen')
  return box
}

/** Ensures the player's auto-hiding controls are visible (tapping the bottom zone toggles them). */
export async function revealControls(screen: Screen) {
  const exit = button(screen, t('a11y.exitDeck'))
  if (await settled(exit.waitFor({state: 'visible', timeout: 300}))) return
  const box = await card(screen)
  // The Question is vertically centred, so ~1.85× its midpoint lands in the bottom strip (below menuZoneTop, above the home indicator).
  // On a foldable 1.85× falls on the system taskbar, so a miss tries higher; a tap that hides the bar is undone by the next.
  for (const factor of [1.85, 1.7, 1.55]) {
    await screen.tapAt({x: box.x + box.width / 2, y: Math.round((box.y + box.height / 2) * factor)})
    if (await settled(exit.waitFor({state: 'visible', timeout: 3_000}))) return
  }
  await expect(exit).toBeVisible()
}

/** Swipes the card on to the next question or back, the way the app language swipes (Hebrew mirrors). */
export async function swipeCard(screen: Screen, step: 'next' | 'back') {
  const box = await card(screen)
  const y = box.y + box.height / 2
  const [right, left] = [box.x + box.width * 0.9, box.x + box.width * 0.1]
  const towardLeft = (step === 'next') === (swipeAxis(uiLanguage) === 1)
  const [from, to] = towardLeft ? [right, left] : [left, right]
  await screen.swipe({from: {x: from, y}, to: {x: to, y}, duration: 300})
}

/** Opens the Settings sheet from the landing. */
export const openSettings = (screen: Screen) =>
  tapUntil(button(screen, t('home.settings')), settingsSheet(screen))

/** Closes the Settings sheet, from its main page, with a tap on the dimmed screen above it. */
export async function closeSettings(screen: Screen) {
  for (let tries = 3; tries > 0; tries--) {
    // Android names the dimmed area; iOS doesn't, so tap above the sheet's first row, off the sheet on every screen.
    const scrim = screen.getByLabel('Close sheet', {exact: true})
    if (await settled(scrim.waitFor({timeout: 300}))) await settled(scrim.tap())
    else {
      const first = await settingsSheet(screen).boundingBox()
      if (first) await settled(screen.tapAt({x: first.x + first.width / 2, y: first.y / 4}))
    }
    // Android's scrim outlives the rows by up to a second, and until it goes the Question's text reads as the whole window.
    if (await settled(settingsSheet(screen).waitFor({state: 'hidden', timeout: 3_000})))
      return expect(scrim).toBeHidden()
  }
  await expect(settingsSheet(screen)).toBeHidden()
}

/** A Settings row that opens a page: "Language" on iOS, "Language, English" on Android, never Second language. */
export const row = (screen: Screen, label: string) =>
  button(screen, new RegExp(`^${label}(, .*)?$`))

/** A Settings row shows `value`: as the button's value on iOS, inside its name on Android. */
export async function expectRowValue(screen: Screen, label: string, value: string) {
  if (await settled(expect(row(screen, label)).toHaveValue(value, {timeout: 2_000}))) return
  await expect(button(screen, `${label}, ${value}`)).toBeVisible()
}

// A page's option rows are buttons named for the language; Português comes before Português (Brasil).
const option = (screen: Screen, name: string) => button(screen, name).first()

/** Opens Settings from the landing, picks the Language `to` on its page, and closes it; the app's words follow it. */
export async function pickLanguage(screen: Screen, to: Language) {
  const choice = option(screen, languageName(to))
  await openSettings(screen)
  await tapUntil(row(screen, t('settings.language')), button(screen, t('settings.backToSettings')))
  // A short screen (the folded iPhone Duo) lists only the rows in view.
  if (!(await settled(choice.waitFor({timeout: 2_000}))))
    await screen.scrollUntilVisible(choice, {direction: 'down', timeout: 15_000})
  // The pick goes back to Settings on its own; a tap while the sheet is still growing can miss, so it retries.
  await tapUntil(choice, button(screen, t('settings.backToSettings')), 'hidden')
  uiLanguage = to
  await closeSettings(screen)
}

/** Opens Settings from the landing, picks a View on the Gameplay page, and closes it. */
export async function pickView(screen: Screen, view: 'Card' | 'Full') {
  const segment = button(
    screen,
    `${t('settings.view')}: ${t(view === 'Card' ? 'settings.viewCard' : 'settings.viewFullScreen')}`
  )
  await openSettings(screen)
  await tapUntil(row(screen, t('settings.gameplay')), segment)
  await segment.tap()
  await button(screen, t('settings.backToSettings')).tap()
  await closeSettings(screen)
}

/** Opens Settings from the landing, taps a Theme segment, and closes it. */
export async function pickTheme(screen: Screen, theme: 'System' | 'Light' | 'Dark') {
  await openSettings(screen)
  await pause(500)
  await button(screen, `${t('settings.theme')}: ${t(`settings.theme${theme}`)}`).tap()
  await pause(400)
  await closeSettings(screen)
}
