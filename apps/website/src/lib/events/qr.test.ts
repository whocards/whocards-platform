import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'

import {beforeAll, describe, expect, it} from 'vitest'
import {prepareZXingModule, readBarcodes} from 'zxing-wasm/reader'
import {eventQrUrl, eventUtmUrl, events, parseEvents} from '~data/events'
import type {QrStyle} from '~data/events'
import {brandedQrSvg, qrPng} from './qr'

const SITE = 'https://whocards.cc'
// Poster print size and a small on-screen size.
const WIDTHS = [2048, 150]

const decode = async (svg: string, width: number) => {
  const [result] = await readBarcodes(new Blob([new Uint8Array(qrPng(svg, width))]), {
    formats: ['QRCode'],
  })
  return result?.text
}

beforeAll(() => {
  const wasm = createRequire(import.meta.url).resolve('zxing-wasm/reader/zxing_reader.wasm')
  // Local binary: the default fetches the wasm from a CDN.
  prepareZXingModule({overrides: {wasmBinary: readFileSync(wasm).buffer}})
})

describe('event links', () => {
  it('tags the event URL with UTM source, medium and the slug as campaign', () => {
    expect(eventUtmUrl(SITE, 'sdd-2026', 'newsletter', 'email')).toBe(
      'https://whocards.cc/events/sdd-2026?utm_source=newsletter&utm_medium=email&utm_campaign=sdd-2026'
    )
    expect(eventQrUrl(SITE, 'sdd-2026')).toBe(
      'https://whocards.cc/events/sdd-2026?utm_source=poster&utm_medium=qr&utm_campaign=sdd-2026'
    )
  })
})

describe('event config', () => {
  const valid = events['sdd-2026']

  it('keys each event by its slug', () => {
    for (const [slug, event] of Object.entries(events)) expect(event.slug).toBe(slug)
  })

  it.each([
    ['a slug without its year', {slug: 'sdd'}, 'ending in its year'],
    ['an uppercase slug', {slug: 'SDD-2026'}, 'ending in its year'],
    ['a named color', {brand: {...valid.brand, primary: 'purple'}}, '#rrggbb'],
    ['an unknown deck', {deck: 'no-such-deck'}, 'a deck slug'],
    ['a remote logo', {logo: 'https://example.com/logo.png'}, 'data:image/'],
    ['a hosted game on another event', {slug: 'other-2027'}, "deck 'hosted' renders the sdd-2026"],
  ])('refuses %s', (_, change, message) => {
    expect(() => parseEvents([{...valid, ...change}])).toThrow(message)
  })

  it('refuses a duplicate slug', () => {
    expect(() => parseEvents([valid, valid])).toThrow('duplicate event slug: sdd-2026')
  })
})

describe('branded QR', () => {
  it.each(
    Object.values(events).flatMap((event) => WIDTHS.map((width) => [event.slug, width] as const))
  )('%s decodes to its UTM URL at %ipx', async (slug, width) => {
    const event = events[slug]
    const url = eventQrUrl(SITE, slug)
    expect(await decode(brandedQrSvg(url, event.qr, event.logo), width)).toBe(url)
  })

  const styles: [string, QrStyle][] = [
    [
      'light on dark',
      {foreground: '#f9d75f', background: '#0d051f', modules: 'rounded', corners: 'rounded'},
    ],
    [
      'square, no gradient',
      {foreground: '#000000', background: '#ffffff', modules: 'square', corners: 'square'},
    ],
  ]
  it.each(styles)('decodes %s at every size', async (_, style) => {
    const url = eventQrUrl(SITE, 'sdd-2026')
    for (const width of WIDTHS)
      expect(await decode(brandedQrSvg(url, style, events['sdd-2026'].logo), width)).toBe(url)
  })
})
