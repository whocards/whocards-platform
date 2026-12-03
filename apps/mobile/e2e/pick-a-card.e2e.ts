import {test} from '@e2e-dev/mobile'
import {expect} from 'e2e'

import {button, launchClean, startPlay} from './support'

// Pick a Card shuffles, so the flow follows the deal buttons, not question text.
test('Pick a Card deals a card, puts it down, and Back re-reads it', async ({
  app,
  device,
  platform,
  screen,
}) => {
  const fixtures = {app, device, platform, screen}
  // A fresh install starts in Card view (Pick a Card).
  await launchClean(fixtures)
  await startPlay(screen)

  const pick = button(screen, 'Pick a card')
  await expect(pick).toBeVisible({timeout: 30_000})
  await pick.tap()
  await expect(pick).toBeHidden()

  // A tap anywhere on the dealt card puts it down.
  await screen.getByTestId('language-swap').tap()
  await expect(pick).toBeVisible()

  // Bring the controls back if they've already auto-hidden (tapping above the deck toggles them).
  const prev = button(screen, 'previous question')
  const visible = await prev.waitFor({state: 'visible', timeout: 300}).then(
    () => true,
    () => false
  )
  if (!visible) {
    const deck = await pick.boundingBox()
    if (!deck) throw new Error('e2e: the pick button has no frame')
    await screen.tapAt({x: deck.x + deck.width / 2, y: deck.y / 2})
  }
  await prev.tap()
  await expect(pick).toBeHidden()
})
