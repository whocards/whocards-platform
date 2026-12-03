import {test} from '@e2e-dev/mobile'
import {expect} from 'e2e'

import {launchClean, openQuestion} from './support'

// The screenshots show the Card in the bundled Noto faces (issue #1); Japanese is told apart by its kana.
const CARDS = [
  {language: 'zh', text: /[一-鿿]/},
  {language: 'jp', text: /[぀-ヿ]/},
] as const

test('A Mandarin and a Japanese card render, in Light and in Dark', async ({
  app,
  device,
  platform,
  screen,
}) => {
  const fixtures = {app, device, platform, screen}
  await launchClean(fixtures)
  for (const theme of ['light', 'dark'] as const) {
    for (const card of CARDS) {
      // A test build takes the Language and Theme off the link, so no Settings taps.
      await openQuestion(fixtures, 1, {state: {lang: card.language, theme}})
      // The toolbar's labels are in the Card's Language too, so only the Question's own text counts.
      await expect(screen.getByTestId('language-swap').filter({hasText: card.text})).toBeVisible()
      await app.screenshot(`${card.language}-${theme}`)
    }
  }
})
