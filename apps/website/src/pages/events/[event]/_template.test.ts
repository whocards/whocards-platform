import {getContainerRenderer} from '@astrojs/react'
import {experimental_AstroContainer as AstroContainer} from 'astro/container'
import {loadRenderers} from 'astro:container'
import {describe, expect, it, vi} from 'vitest'
import {events, parseEvents} from '~data/events'
import Index from './index.astro'
import Play from './play.astro'

// The pages import ~env, which validates server vars CI doesn't set.
vi.mock('~env', () => ({env: {}}))

const fixture = parseEvents([
  {
    ...events['sdd-2026'],
    slug: 'fixture-fest-2027',
    name: 'Fixture Fest 2027',
    dates: {start: '2027-06-04', end: '2027-06-06'},
    deck: 'ai-at-work',
    copy: {title: 'Fixture Fest 2027 · WhoCards', description: 'Draw a Card and ask.'},
  },
])['fixture-fest-2027']

const render = async (page: typeof Index, path: string) =>
  (
    await AstroContainer.create({
      renderers: await loadRenderers([getContainerRenderer()]),
      astroConfig: {site: 'https://whocards.cc'},
    })
  ).renderToString(page, {
    props: {event: fixture},
    params: {event: 'fixture-fest-2027'},
    request: new Request(`https://whocards.cc${path}`),
  })

describe('event template for a deck event', () => {
  it('renders the landing with name, dates, copy and the play link', async () => {
    const html = await render(Index, '/events/fixture-fest-2027')
    expect(html).toContain('Fixture Fest 2027')
    expect(html).toContain('June 4, 2027 – June 6, 2027')
    expect(html).toContain('Draw a Card and ask.')
    expect(html).toContain('href="/events/fixture-fest-2027/play"')
  })

  it('renders the play page with the event deck', async () => {
    const html = await render(Play, '/events/fixture-fest-2027/play')
    expect(html).toContain('ai-at-work')
  })
})
