import {expect, test} from '@playwright/test'

// No submit: a valid order would write to Postgres and the sheet.
test('the order form shows deck prices and the total with shipping before submit', async ({
  page,
}) => {
  await page.goto('/request-cards')
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Order WhoCards')
  await expect(page.getByText('29 EUR a deck, 24 EUR a deck from 5 decks')).toBeVisible()
  // Offers are off by default (no database in CI), so the page shows none.
  await expect(page.locator('#offers')).toHaveCount(0)

  const summary = page.locator('#order-summary')
  await expect(summary).toHaveText('1 deck: 29 EUR. Choose a country to see your total.')

  await page.locator('select[name="country"]').selectOption('US')
  await expect(summary).toHaveText('Total: 44 EUR (29 EUR for 1 deck, 15 EUR shipping to the US)')

  const quantity = page.locator('input[name="quantity"]')
  await quantity.fill('3')
  await expect(summary).toHaveText('Total: 102 EUR (87 EUR for 3 decks, 15 EUR shipping to the US)')

  await quantity.fill('10')
  await expect(summary).toHaveText('10 decks: we will email you a quote.')
})
