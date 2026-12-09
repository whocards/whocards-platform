import {describe, expect, it} from 'vitest'
import {OFFERS, offersFor} from './offers'
import {SITE_SETTINGS, parseSiteSettings} from './site-settings'

describe('offers', () => {
  it('each has a unique id, copy, a page and its own Site setting', () => {
    expect(new Set(OFFERS.map(({id}) => id)).size).toBe(OFFERS.length)
    expect(new Set(OFFERS.map(({setting}) => setting)).size).toBe(OFFERS.length)
    for (const offer of OFFERS) {
      expect(offer.title).not.toBe('')
      expect(offer.pitch).not.toBe('')
      expect(offer.surfaces.length).toBeGreaterThan(0)
      expect(SITE_SETTINGS[offer.setting].default.enabled).toBe(false)
    }
  })

  it('shows none by default', () => {
    const settings = parseSiteSettings([])
    expect(offersFor('request-cards', settings)).toEqual([])
    expect(offersFor('events', settings)).toEqual([])
  })

  it('shows a switched-on offer on its pages only, at the stored price', () => {
    const settings = parseSiteSettings([
      {key: 'offerCustomDeck', value: {enabled: true, price: 1500}},
      {key: 'offerEventGame', value: {enabled: true, price: 400}},
    ])
    expect(offersFor('events', settings)).toEqual([
      expect.objectContaining({id: 'event-game', price: 400}),
      expect.objectContaining({id: 'custom-deck', price: 1500}),
    ])
    expect(offersFor('request-cards', settings).map(({id}) => id)).toEqual(['custom-deck'])
  })
})
