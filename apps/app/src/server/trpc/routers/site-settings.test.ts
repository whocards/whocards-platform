import {PGlite} from '@electric-sql/pglite'
import {generateDrizzleJson, generateMigration} from 'drizzle-kit/api'
import {drizzle} from 'drizzle-orm/pglite'
import {beforeAll, describe, expect, it, vi} from 'vitest'

import {CARD_ORDER_PRICES} from '../../../../../website/src/constants/card-order'
import {siteSetting} from '../../../../../website/src/server/db/schema'
import {createCallerFactory} from '../trpc'

const client = new PGlite()
const db = drizzle(client)
vi.mock('../../db', () => ({db}))

const {siteSettingsRouter} = await import('./site-settings')

const caller = (role: 'owner' | 'admin' | 'member') =>
  createCallerFactory(siteSettingsRouter)({
    user: {id: `u-${role}`, email: `${role}@example.com`, name: role},
    membership: {organizationId: 'org', role},
  })

const setting = async (key: string) =>
  (await caller('admin').list()).find((item) => item.key === key)

beforeAll(async () => {
  const statements = await generateMigration(
    generateDrizzleJson({}),
    generateDrizzleJson({siteSetting})
  )
  for (const statement of statements) await client.exec(statement)
}, 60_000)

describe('siteSettings', () => {
  it('is for admins and owners only', async () => {
    await expect(caller('member').list()).rejects.toThrow('Requires admin')
    await expect(
      caller('member').set({key: 'playAppAsk', value: {enabled: false, after: 8}})
    ).rejects.toThrow('Requires admin')
    await expect(caller('member').reset({key: 'playAppAsk'})).rejects.toThrow('Requires admin')
    await expect(caller('owner').list()).resolves.toHaveLength(3)
  })

  it('saves, lists and resets a setting', async () => {
    expect(await setting('playEmailAsk')).toMatchObject({
      default: {enabled: true, after: 3},
      value: null,
    })
    await caller('owner').set({key: 'playEmailAsk', value: {enabled: false, after: 5}})
    expect(await setting('playEmailAsk')).toMatchObject({
      value: {enabled: false, after: 5},
      updatedBy: 'owner@example.com',
    })
    await caller('admin').set({key: 'playEmailAsk', value: {enabled: true, after: 4}})
    expect(await setting('playEmailAsk')).toMatchObject({
      value: {enabled: true, after: 4},
      updatedBy: 'admin@example.com',
    })
    await caller('admin').reset({key: 'playEmailAsk'})
    expect((await setting('playEmailAsk'))?.value).toBeNull()
  })

  it.each([
    ['a zero price', {...CARD_ORDER_PRICES, deckPrice: 0}, 'Too small'],
    [
      'a negative price',
      {...CARD_ORDER_PRICES, shipping: {...CARD_ORDER_PRICES.shipping, uk: -5}},
      'Too small',
    ],
    ['a fractional price', {...CARD_ORDER_PRICES, deckPrice: 29.5}, 'expected int'],
    ['a runaway price', {...CARD_ORDER_PRICES, deckPrice: 5000}, 'Too big'],
    ['a volume threshold at the quote', {...CARD_ORDER_PRICES, volumeFrom: 10}, 'must start below'],
    [
      'a missing shipping zone',
      {...CARD_ORDER_PRICES, shipping: {eu: 8, uk: 12, us: 15}},
      'received undefined',
    ],
  ])('refuses %s', async (_, value, message) => {
    await expect(caller('admin').set({key: 'cardOrderPrices', value})).rejects.toThrow(message)
    expect((await setting('cardOrderPrices'))?.value).toBeNull()
  })

  it.each([
    ['an ask at Question 0', {key: 'playAppAsk', value: {enabled: true, after: 0}}, 'Too small'],
    ['an ask with no switch', {key: 'playAppAsk', value: {after: 8}}, 'expected boolean'],
    ['an unknown key', {key: 'nope', value: true}, 'Unknown setting'],
  ])('refuses %s', async (_, input, message) => {
    // @ts-expect-error invalid on purpose
    await expect(caller('admin').set(input)).rejects.toThrow(message)
  })

  it('saves prices in range', async () => {
    const value = {...CARD_ORDER_PRICES, deckPrice: 500, volumeDeckPrice: 1}
    await caller('admin').set({key: 'cardOrderPrices', value})
    expect((await setting('cardOrderPrices'))?.value).toEqual(value)
  })
})
