import {describe, expect, it} from 'vitest'
import {isDeckQuantity, orderSummary, orderTotal, shippingZone} from './card-order'

describe('orderTotal', () => {
  it.each([
    ['HU', 'eu', 29 + 8],
    ['DE', 'eu', 29 + 8],
    ['GB', 'uk', 29 + 12],
    ['US', 'us', 29 + 15],
    ['IL', 'world', 29 + 18],
  ])('one deck to %s ships in zone %s', (country, zone, total) => {
    expect(orderTotal(1, country)).toMatchObject({zone, decks: 29, total})
  })

  it('prices the five-deck bundle', () => {
    expect(orderTotal(5, 'FR')).toEqual({zone: 'eu', decks: 110, shipping: 8, total: 118})
  })

  it('quotes ten or more decks', () => {
    expect(orderTotal(10, 'US')).toEqual({zone: 'us', total: null})
  })
})

describe('shippingZone', () => {
  it('puts unknown codes in the rest of the world', () => {
    expect(shippingZone('')).toBe('world')
    expect(shippingZone('CH')).toBe('world')
  })
})

describe('isDeckQuantity', () => {
  it('takes 1, 5, or 10 and up', () => {
    expect([1, 2, 5, 9, 10, 200].map(isDeckQuantity)).toEqual([
      true,
      false,
      true,
      false,
      true,
      true,
    ])
  })
})

describe('orderSummary', () => {
  it('waits for a country before showing a total', () => {
    expect(orderSummary(1, '')).toBe('Decks: 29 EUR. Choose a country to see your total.')
  })

  it('adds shipping for the chosen country', () => {
    expect(orderSummary(5, 'GB')).toBe('Total: 122 EUR (110 EUR decks, 12 EUR shipping to the UK)')
  })

  it('quotes ten or more', () => {
    expect(orderSummary(12, 'GB')).toBe('12 decks: we will email you a quote.')
  })
})
