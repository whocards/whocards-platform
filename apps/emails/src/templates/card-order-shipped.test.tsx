import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

import {CardOrderShippedEmail, cardOrderShippedText} from './card-order-shipped'

const props = {name: 'Sam', decks: 3}
const trackingUrl = 'https://example.test/track/abc'

describe('CardOrderShippedEmail', () => {
  it('says the decks are posted from Hungary and how long post takes', async () => {
    const html = await render(<CardOrderShippedEmail {...props} />)
    expect(html).toContain('Hi Sam,')
    expect(html).toContain('3 decks, sent from Hungary')
    expect(html).toContain('within the EU usually takes about a week')
    expect(html).toContain('two to three weeks')
  })

  it('links tracking and shows the note only when given', async () => {
    const bare = await render(<CardOrderShippedEmail {...props} />)
    expect(bare).not.toContain('follow the parcel')
    const full = await render(
      <CardOrderShippedEmail {...props} note="Extra Cards inside." trackingUrl={trackingUrl} />
    )
    expect(full).toContain(`href="${trackingUrl}"`)
    expect(full).toContain('Extra Cards inside.')
  })

  it('has a plain-text twin', () => {
    expect(cardOrderShippedText(props)).not.toContain('follow the parcel')
    const text = cardOrderShippedText({
      ...props,
      decks: 1,
      trackingUrl,
      note: 'Extra Cards inside.',
    })
    expect(text).toContain('1 deck, sent from Hungary')
    expect(text).toContain(`You can follow the parcel here: ${trackingUrl}`)
    expect(text).toContain('Extra Cards inside.')
  })
})
