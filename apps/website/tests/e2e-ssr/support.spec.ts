import {expect, test} from '@playwright/test'

// The suite runs with PUBLIC_SUPPORT_URL unset (.env.example leaves it empty).
test('/support redirects home and nothing links to it while no support URL is set', async ({
  page,
}) => {
  const res = await page.goto('/support')
  expect(new URL(res!.url()).pathname).toBe('/')
  await expect(page.locator('a[href="/support"]')).toHaveCount(0)
})
