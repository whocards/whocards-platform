import {test} from '@e2e-dev/mobile'
import {expect} from 'e2e'

import {
  expectRowValue,
  button,
  closeSettings,
  languageName,
  launchClean,
  pickLanguage,
  row,
  pickView,
  revealControls,
  startPlay,
  swipeCard,
  t,
  tapUntil,
} from './support'

test('Play in Hebrew, swipe both ways, open Settings mid-play, and share', async ({
  app,
  device,
  platform,
  screen,
}) => {
  const fixtures = {app, device, platform, screen}
  await launchClean(fixtures)
  await pickView(screen, 'Full')
  await pickLanguage(screen, 'he')
  await startPlay(screen)

  await swipeCard(screen, 'next')
  await swipeCard(screen, 'back')

  // The player's gear opens the sheet on its Gameplay page, Settings one Back away.
  await revealControls(screen)
  const back = button(screen, t('settings.backToSettings'))
  await tapUntil(button(screen, t('a11y.openSettings')), back)
  await tapUntil(back, row(screen, t('settings.language')))
  await expectRowValue(screen, t('settings.language'), languageName('he'))
  await expect(row(screen, t('settings.gameplay'))).toBeVisible()
  await closeSettings(screen)

  // The toolbar hides 3 s after it shows, so each try brings it back first.
  const link = button(screen, t('share.link'))
  for (let tries = 3; tries > 0; tries--) {
    await revealControls(screen)
    await button(screen, t('a11y.shareQuestion'))
      .tap()
      .catch(() => {})
    if (
      await link.waitFor({timeout: 3_000}).then(
        () => true,
        () => false
      )
    )
      break
  }
  await expect(link).toBeVisible()
})
