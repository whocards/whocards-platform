import {expect, test} from '@playwright/test'

// No submit: a valid order would write to Postgres and the sheet.
test('the order form shows deck price and the total with shipping before submit', async ({
  page,
}) => {
  await page.goto('/request-cards')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Order WhoCards')
  await expect(page.getByLabel('1 deck: 29 EUR')).toBeChecked()

  const summary = page.locator('#order-summary')
  await expect(summary).toHaveText('Decks: 29 EUR. Choose a country to see your total.')

  await page.locator('select[name="country"]').selectOption('GB')
  await expect(summary).toHaveText('Total: 41 EUR (29 EUR decks, 12 EUR shipping to the UK)')

  await page.getByLabel('5 decks: 110 EUR').check()
  await expect(summary).toContainText('Total: 122 EUR')

  await page.getByLabel('10 or more: we will quote').check()
  await expect(page.locator('input[name="quantity"]')).toBeVisible()
  await expect(summary).toHaveText('10 decks: we will email you a quote.')
})
