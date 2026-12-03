import {test} from '@e2e-dev/mobile'

import {launchClean, openQuestion, revealControls} from './support'

// Alignment is checked by eye on the screenshots: English reads left-aligned, Hebrew right.
test('A card reads left-aligned in English and right-aligned in Hebrew', async ({
  app,
  device,
  platform,
  screen,
}) => {
  const fixtures = {app, device, platform, screen}
  await launchClean(fixtures)
  await openQuestion(fixtures, 1, {state: {lang: 'en'}})
  await revealControls(screen)
  await app.screenshot('en-ltr')

  await openQuestion(fixtures, 1, {state: {lang: 'he'}})
  await revealControls(screen)
  await app.screenshot('he-rtl')
})
