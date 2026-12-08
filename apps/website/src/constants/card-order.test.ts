import {describe, expect, it} from 'vitest'
import {orderSummary, orderTotal, shippingZone} from './card-order'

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

  it.each([
    [3, 'US', 87, 15, 102],
    [4, 'HU', 116, 8, 124],
    [5, 'FR', 110, 8, 118],
    [9, 'GB', 198, 12, 210],
  ])('prices %i decks to %s per deck', (quantity, country, decks, shipping, total) => {
    expect(orderTotal(quantity, country)).toMatchObject({decks, shipping, total})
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

describe('orderSummary', () => {
  it('waits for a country before showing a total', () => {
    expect(orderSummary(1, '')).toBe('1 deck: 29 EUR. Choose a country to see your total.')
  })

  it('adds shipping for the chosen country', () => {
    expect(orderSummary(3, 'US')).toBe(
      'Total: 102 EUR (87 EUR for 3 decks, 15 EUR shipping to the US)'
    )
  })

  it('quotes ten or more', () => {
    expect(orderSummary(12, 'GB')).toBe('12 decks: we will email you a quote.')
  })

  it('asks for a quantity when the field is empty', () => {
    expect(orderSummary(0, 'GB')).toBe('Enter how many decks you need.')
  })
})
