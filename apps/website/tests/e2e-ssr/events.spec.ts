import {expect, test} from '@playwright/test'

// No submit: a valid request would send a real email.
test('the events page shows the pitch and a request form with its required fields', async ({
  page,
}) => {
  await page.goto('/events')
  await expect(page.getByRole('heading', {level: 1, name: 'WhoCards for your event'})).toBeVisible()

  const form = page.locator('form[action="/events#request"]')
  for (const name of ['name', 'email', 'event']) {
    await expect(form.locator(`input[name="${name}"]`)).toHaveAttribute('required', '')
  }
  await expect(form.locator('input[name="organization"]')).not.toHaveAttribute('required', '')
  // Offers are off by default (no database in CI), so the page shows none.
  await expect(page.locator('#offers')).toHaveCount(0)
})
