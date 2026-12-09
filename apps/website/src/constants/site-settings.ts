import {z} from 'zod'

import {CARD_ORDER_PRICES} from './card-order'

// Website switches edited on the app's Site settings page. Shared by both apps: the app validates
// writes with these schemas, the website reads with them and falls back to each default.
// Imported by the app by relative path, so no `~` aliases here.

const whole = (min: number, max: number) => z.number().int().min(min).max(max)

const ask = (after: number) => ({
  schema: z.object({enabled: z.boolean(), after: whole(1, 50)}),
  default: {enabled: true, after},
  fields: {enabled: 'Show it', after: 'After this many Questions'},
})

const eur = whole(1, 500)

const offer = (label: string, price: number) => ({
  label: `Offer: ${label}`,
  description:
    'A priced "tell me when" button; nothing is charged. Title and pitch are in the code.',
  schema: z.object({enabled: z.boolean(), price: whole(1, 100_000)}),
  default: {enabled: false, price},
  fields: {enabled: 'Show it', price: 'Price (EUR)'},
})

export const SITE_SETTINGS = {
  playEmailAsk: {
    label: 'Play: email ask',
    description: 'Web Play asks for an email once this many distinct Questions were shown.',
    ...ask(3),
  },
  playAppAsk: {
    label: 'Play: get-the-app ask',
    description: 'Web Play offers the app on phones once this many distinct Questions were shown.',
    ...ask(8),
  },
  cardOrderPrices: {
    label: 'Card order prices',
    description: 'Whole EUR on the Order WhoCards page. The order total is computed from these.',
    schema: z
      .object({
        deckPrice: eur,
        volumeDeckPrice: eur,
        volumeFrom: whole(2, 1000),
        quoteFrom: whole(2, 1000),
        shipping: z.object({eu: eur, uk: eur, us: eur, world: eur}),
      })
      .refine((p) => p.volumeDeckPrice <= p.deckPrice, {
        message: 'The volume price can’t be above the deck price.',
        path: ['volumeDeckPrice'],
      })
      .refine((p) => p.volumeFrom < p.quoteFrom, {
        message: 'The volume price must start below the quote threshold.',
        path: ['volumeFrom'],
      }),
    default: CARD_ORDER_PRICES,
    fields: {
      deckPrice: 'Price per deck',
      volumeDeckPrice: 'Volume price per deck',
      volumeFrom: 'Volume price from (decks)',
      quoteFrom: 'Quote by email from (decks)',
      'shipping.eu': 'Shipping to the EU',
      'shipping.uk': 'Shipping to the UK',
      'shipping.us': 'Shipping to the US',
      'shipping.world': 'Shipping to the rest of the world',
    },
  },
  offerPractitionerPack: offer('practitioner pack', 129),
  offerEventGame: offer('Hosted Game for an event', 390),
  offerCustomDeck: offer('custom deck run (from)', 1400),
} satisfies Record<
  string,
  {
    label: string
    description: string
    schema: z.ZodType
    default: unknown
    fields: Record<string, string>
  }
>

export type SiteSettingKey = keyof typeof SITE_SETTINGS
export type SiteSettings = {[K in SiteSettingKey]: z.infer<(typeof SITE_SETTINGS)[K]['schema']>}

export const isSiteSettingKey = (key: unknown): key is SiteSettingKey =>
  typeof key === 'string' && Object.hasOwn(SITE_SETTINGS, key)

export const SITE_SETTING_KEYS = Object.keys(SITE_SETTINGS).filter(isSiteSettingKey)

/** Stored rows to settings: a missing, unknown or invalid value gives that setting's default. */
export const parseSiteSettings = (rows: {key: string; value: unknown}[]): SiteSettings => {
  const stored = new Map(rows.map((row) => [row.key, row.value]))
  const settings = Object.fromEntries(
    SITE_SETTING_KEYS.map((key) => {
      const parsed = SITE_SETTINGS[key].schema.safeParse(stored.get(key))
      return [key, parsed.success ? parsed.data : SITE_SETTINGS[key].default]
    })
  )
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- one entry per key, each parsed by that key's own schema.
  return settings as SiteSettings
}
