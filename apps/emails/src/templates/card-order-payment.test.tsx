import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

import {CardOrderPaymentEmail, cardOrderPaymentText} from './card-order-payment'

const props = {name: 'Dana', decks: 1, total: 37, paymentUrl: 'https://example.com/pay/abc'}

describe('CardOrderPaymentEmail', () => {
  it('renders the order and links the payment URL', async () => {
    const html = await render(<CardOrderPaymentEmail {...props} />)
    expect(html).toContain('Hi Dana,')
    expect(html).toContain('1 deck, and the total is 37 EUR')
    expect(html).toContain('href="https://example.com/pay/abc"')
  })

  it('has a plain-text twin with the payment URL', () => {
    const text = cardOrderPaymentText({...props, decks: 5, total: 118})
    expect(text).toContain('5 decks, and the total is 118 EUR')
    expect(text).toContain('Pay for my order: https://example.com/pay/abc')
  })
})
