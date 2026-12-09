import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

import {CardOrderFollowUpEmail, cardOrderFollowUpText} from './card-order-follow-up'

const props = {name: 'Sam', decks: 2, total: 64, paymentUrl: 'https://example.test/pay/abc'}

describe('CardOrderFollowUpEmail', () => {
  it('renders the order, the payment link and a way to say no', async () => {
    const html = await render(<CardOrderFollowUpEmail {...props} />)
    expect(html).toContain('Hi Sam,')
    expect(html).toContain('2 decks of WhoCards')
    expect(html).toContain('the total is 64 EUR')
    expect(html).toContain('href="https://example.test/pay/abc"')
    expect(html).toContain('no thanks')
  })

  it('shows the note only when given', async () => {
    expect(await render(<CardOrderFollowUpEmail {...props} />)).not.toContain('No rush')
    expect(await render(<CardOrderFollowUpEmail {...props} note="No rush." />)).toContain(
      'No rush.'
    )
  })

  it('has a plain-text twin', () => {
    expect(cardOrderFollowUpText(props)).not.toContain('No rush')
    const text = cardOrderFollowUpText({...props, note: 'No rush.'})
    expect(text).toContain('the total is 64 EUR')
    expect(text).toContain('No rush.\n\nPay for my order: https://example.test/pay/abc')
    expect(text).toContain('Reply "no thanks"')
  })
})
