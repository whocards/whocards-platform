import {join} from 'node:path'

import {test} from '@e2e-dev/mobile'
import {pool} from '@whocards/decks/pool'
import type {Screen} from 'e2e'
import {expect} from 'e2e'

import {screenshot} from '../scripts/devices.mjs'
import type {Language} from './support'
import {button, launchClean, openQuestion, t} from './support'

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

// The Duo's hinge pose across languages; unknown until the first fold, or after one that threw.
let pose: 'open' | 'closed' | undefined

for (const lang of STORE_LANGS ?? ['en']) {
  test(
    `Store listing frames (${lang})`,
    {tags: ['screenshots']},
    async ({app, device, platform, screen}) => {
      const {E2E_DEVICE, STORE_DIR} = process.env
      if (!E2E_DEVICE || !STORE_DIR)
        throw new Error('e2e: run through `pnpm -F mobile screenshots`')
      if (!isLanguage(lang)) throw new Error(`e2e: STORE_LANG "${lang}" is not an app language`)
      const dir = STORE_LANGS ? join(STORE_DIR, lang) : STORE_DIR
      const shoot = (name: string) => screenshot(E2E_DEVICE, join(dir, `${name}.png`))
      const fixtures = {app, device, platform, screen}
      const hidden = () =>
        expect(button(screen, t('a11y.nextQuestion'))).toBeHidden({timeout: 10_000})
      const toolbar = () =>
        expect(button(screen, t('a11y.nextQuestion'))).toBeVisible({timeout: 10_000})

      // The iPhone Duo (STORE_FOLD=1) shoots Card and Share folded, Bilingual and Tabletop open, with the toolbar so the big screen isn't empty.
      const foldable = process.env.STORE_FOLD === '1'
      const unfold = async (open: boolean) => {
        if (!foldable || pose === (open ? 'open' : 'closed')) return
        pose = undefined
        await device.fold(open ? 'open' : 'closed')
        // The open Duo comes up in landscape.
        if (open) await device.setOrientation('portrait')
        pose = open ? 'open' : 'closed'
      }
      const openState: Record<string, string> = foldable ? {bar: '1'} : {}
      const openReady = foldable ? toolbar : hidden

      // Each link sets its frame's whole state, so frames don't depend on one another; dark but for Tabletop.
      const frame = (
        q: number,
        view: 'card' | 'full',
        state: Record<string, string>,
        asks = false
      ) =>
        openQuestion(fixtures, q, {
          view,
          asks,
          state: {lang, second: 'none', theme: 'dark', tabletop: '0', ...state},
        })

      await unfold(false)
      await launchClean(fixtures)
      // The app counts an open 2 s in and asks on the second, so this launch must count for only the first link to bring the prompt.
      await pause(2_500)

      // 01-card: Card view with q=59 ("know better") and the bottom toolbar pinned open.
      await frame(Q_KNOW_BETTER, 'card', {bar: '1'}, true)
      await expectQuestion(screen, Q_KNOW_BETTER, lang)
      await pause(400)
      shoot('01-card')

      // 04-share: Share sheet open with "Ask someone" expanded (placeholder shown, keyboard closed); shot second so the Duo folds only twice.
      await frame(Q_SHARE, 'full', {sheet: 'share-ask'})
      await expect(screen.getByLabel(t('share.namePlaceholder'))).toBeVisible({timeout: 10_000})
      await pause(500)
      shoot('04-share')

      // 02-bilingual: Card view with the closest-mixture language pair.
      await unfold(true)
      await frame(Q_BILINGUAL, 'card', {second: PAIR_LANGUAGE[lang], ...openState})
      await expectQuestion(screen, Q_BILINGUAL, lang)
      await expectQuestion(screen, Q_BILINGUAL, PAIR_LANGUAGE[lang])
      await openReady()
      await pause(400)
      shoot('02-bilingual')

      // 03-tabletop: Light mode, Full view, one language, mirrored.
      await frame(Q_TABLETOP, 'full', {theme: 'light', tabletop: '1', ...openState})
      await expectQuestion(screen, Q_TABLETOP, lang)
      await openReady()
      await pause(400)
      shoot('03-tabletop')

      // Every language ends folded, as the next one starts.
      await unfold(false)
    }
  )
}
