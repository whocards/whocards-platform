import {getContainerRenderer} from '@astrojs/react'
import {experimental_AstroContainer as AstroContainer} from 'astro/container'
import {loadRenderers} from 'astro:container'
import {afterAll, beforeEach, describe, expect, it, vi} from 'vitest'
import {parseSiteSettings} from '~constants/site-settings'
import type {SiteSettings} from '~constants/site-settings'
import Events from '../pages/events/index.astro'
import RequestCards from '../pages/request-cards.astro'

// The pages import ~env, which validates server vars CI doesn't set.
vi.mock('~env', () => ({env: {}}))
const settings = vi.hoisted(() => ({current: undefined as SiteSettings | undefined}))
vi.mock('~server/site-settings', () => ({getSiteSettings: async () => settings.current}))

const render = async (page: typeof Events, path: string) =>
  (
    await AstroContainer.create({
      renderers: await loadRenderers([getContainerRenderer()]),
      astroConfig: {site: 'https://whocards.cc'},
    })
  ).renderToString(page, {request: new Request(`https://whocards.cc${path}`)})

const pages = [
  {path: '/request-cards', page: RequestCards, shown: ['practitioner-pack', 'custom-deck']},
  {path: '/events', page: Events, shown: ['event-game', 'custom-deck']},
]

beforeEach(() => {
  settings.current = parseSiteSettings([])
})
// Suites share one module registry; drop the pages' server modules bound to the mocked env.
afterAll(() => vi.resetModules())

describe.each(pages)('$path', ({path, page, shown}) => {
  it('renders no offer markup or script with every offer off', async () => {
    const html = await render(page, path)
    expect(html).not.toMatch(/offer/i)
    expect(html).not.toContain('Coming soon')
  })

  it('renders each switched-on offer with its price and button', async () => {
    settings.current = parseSiteSettings(
      ['offerPractitionerPack', 'offerEventGame', 'offerCustomDeck'].map((key) => ({
        key,
        value: {enabled: true, price: 1400},
      }))
    )
    const html = await render(page, path)
    const buttons = [...html.matchAll(/data-offer-button="([^"]+)"/g)].map(([, id]) => id)
    expect(buttons).toEqual(shown)
    expect(html).toContain('1,400 EUR')
    expect(html).toContain('id="offer-dialog"')
  })
})
