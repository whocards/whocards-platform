import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

import {BulkOfferEmail, bulkOfferText} from './bulk-offer'

const props = {
  name: 'Sam',
  deckPrice: 30,
  volumeDeckPrice: 25,
  volumeFrom: 5,
  orderUrl: 'https://example.test/order',
}

describe('BulkOfferEmail', () => {
  it('renders both prices, the threshold and the order link', async () => {
    const html = await render(<BulkOfferEmail {...props} />)
    expect(html).toContain('Hi Sam,')
    expect(html).toContain('One deck is 30 EUR. From 5 decks it is 25 EUR a deck')
    expect(html).toContain('href="https://example.test/order"')
  })

  it('shows the note only when given', async () => {
    expect(await render(<BulkOfferEmail {...props} />)).not.toContain('Thursday')
    expect(await render(<BulkOfferEmail {...props} note="Your Thursday group." />)).toContain(
      'Your Thursday group.'
    )
  })

  it('has a plain-text twin', () => {
    expect(bulkOfferText(props)).not.toContain('Thursday')
    const text = bulkOfferText({...props, note: 'Your Thursday group.'})
    expect(text).toContain('One deck is 30 EUR. From 5 decks it is 25 EUR a deck')
    expect(text).toContain('Your Thursday group.\n\nOrder decks: https://example.test/order')
  })
})
