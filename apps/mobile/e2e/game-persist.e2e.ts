import {test} from '@e2e-dev/mobile'
import {expect} from 'e2e'

import {
  button,
  closeSettings,
  expectRowValue,
  launchClean,
  openSettings,
  relaunch,
  pickView,
  startPlay,
  t,
} from './support'

test('The chosen Game survives a relaunch, in Settings and in the player', async ({
  app,
  device,
  platform,
  screen,
}) => {
  const fixtures = {app, device, platform, screen}
  await launchClean(fixtures)
  await pickView(screen, 'Full')

  await relaunch(fixtures)
  await openSettings(screen)
  await expectRowValue(screen, t('settings.gameplay'), t('settings.viewFullScreen'))
  await closeSettings(screen)
  await startPlay(screen)
  await expect(button(screen, t('a11y.exitDeck'))).toBeVisible({timeout: 30_000})
  await expect(button(screen, 'Pick a card')).toBeHidden()
})
