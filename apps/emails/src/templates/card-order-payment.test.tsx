import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

import {CardOrderPaymentEmail, cardOrderPaymentText} from './card-order-payment'

const props = {name: 'Sam', decks: 1, total: 37, paymentUrl: 'https://example.test/pay/abc'}
const note = 'Sorry for the slow reply.\n\nThe last box went out yesterday.'

describe('CardOrderPaymentEmail', () => {
  it('renders the order and links the payment URL', async () => {
    const html = await render(<CardOrderPaymentEmail {...props} />)
    expect(html).toContain('Hi Sam,')
    expect(html).toContain('1 deck, and the total is 37 EUR')
    expect(html).toContain('href="https://example.test/pay/abc"')
  })

  it('has a plain-text twin with the payment URL', () => {
    const text = cardOrderPaymentText({...props, decks: 5, total: 118})
    expect(text).toContain('5 decks, and the total is 118 EUR')
    expect(text).toContain('Pay for my order: https://example.test/pay/abc')
  })

  it('shows a note as paragraphs above the payment button, in both parts', async () => {
    const html = await render(<CardOrderPaymentEmail {...props} note={note} />)
    expect(html.indexOf('The last box went out yesterday.')).toBeLessThan(
      html.indexOf('href="https://example.test/pay/abc"')
    )
    expect(html).toContain('>Sorry for the slow reply.<')
    expect(cardOrderPaymentText({...props, note})).toContain(
      'Sorry for the slow reply.\n\nThe last box went out yesterday.\n\nPay for my order:'
    )
  })

  it('renders exactly as before without a note', async () => {
    expect(await render(<CardOrderPaymentEmail {...props} note="" />)).toBe(
      await render(<CardOrderPaymentEmail {...props} />)
    )
    expect(cardOrderPaymentText(props)).toBe(`Hi Sam,

Thanks for ordering WhoCards. Your order is 1 deck, and the total is 37 EUR, shipping included.

Pay with the link below. We post your decks from Hungary as soon as the payment comes in.

Pay for my order: https://example.test/pay/abc

Thanks,
Avi`)
  })
})
