import {describe, expect, it, vi} from 'vitest'

import {CARD_ORDER_PRICES} from '~constants/card-order'
import {parseSiteSettings} from '~constants/site-settings'
import {siteSetting} from './db/schema'
import {resetTestDb} from './db/test-helpers'

vi.mock('~server/db', () => ({db: {}}))

const {readSiteSettings} = await import('./site-settings')

const defaults = {
  playEmailAsk: {enabled: true, after: 3},
  playAppAsk: {enabled: true, after: 8},
  cardOrderPrices: CARD_ORDER_PRICES,
  offerPractitionerPack: {enabled: false, price: 129},
  offerEventGame: {enabled: false, price: 390},
  offerCustomDeck: {enabled: false, price: 1400},
}

describe('readSiteSettings', () => {
  it('gives the defaults before the table exists', async () => {
    const db = await resetTestDb()
    expect(await readSiteSettings(() => db.select().from(siteSetting))).toEqual(defaults)
  })

  it('gives the defaults when the database hangs', async () => {
    vi.useFakeTimers()
    const settings = readSiteSettings(() => new Promise(() => {}))
    await vi.advanceTimersByTimeAsync(2_000)
    expect(await settings).toEqual(defaults)
    vi.useRealTimers()
  })

  it('gives the defaults with no rows', async () => {
    expect(await readSiteSettings(async () => [])).toEqual(defaults)
  })

  it('uses a stored value and defaults each bad or unknown one', async () => {
    const settings = await readSiteSettings(async () => [
      {key: 'playEmailAsk', value: {enabled: false, after: 5}},
      {key: 'playAppAsk', value: {enabled: true, after: 0}},
      {key: 'cardOrderPrices', value: {...CARD_ORDER_PRICES, deckPrice: -1}},
      {key: 'retired', value: 1},
    ])
    expect(settings).toEqual({...defaults, playEmailAsk: {enabled: false, after: 5}})
  })
})

it('drops keys a stored value has but the schema does not', () => {
  const settings = parseSiteSettings([{key: 'playAppAsk', value: {enabled: false, after: 9, x: 1}}])
  expect(settings.playAppAsk).toEqual({enabled: false, after: 9})
})
