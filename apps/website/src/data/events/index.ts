import {z} from 'zod'
import sddLogo from '~assets/events/sdd-2026.svg?inline'
import {isDeckSlug} from '~data/decks'

// The one event whose page `deck: 'hosted'` renders: the player in pages/events/sdd-2026 is SDD's own.
const HOSTED_SLUG = 'sdd-2026'

const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'a #rrggbb color')

export const eventSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*-20\d\d$/, 'lowercase, ending in its year'),
    name: z.string().min(1),
    dates: z.object({start: z.iso.date(), end: z.iso.date().optional()}).optional(),
    /** Shown on the landing page and in the middle of the QR; a data URI (`?inline` import). */
    logo: z.string().startsWith('data:image/'),
    brand: z.object({primary: color, accent: color, background: color}),
    qr: z.object({
      foreground: color,
      /** Second gradient stop; the modules are a flat `foreground` without it. */
      gradient: color.optional(),
      background: color,
      modules: z.enum(['square', 'rounded', 'dots']),
      corners: z.enum(['square', 'rounded']),
    }),
    /** `hosted`: the page is the hosted workshop game's join screen (only SDD runs one). */
    deck: z.union([
      z.literal('hosted'),
      z.string().refine(isDeckSlug, 'a deck slug from @whocards/decks'),
    ]),
    copy: z.object({title: z.string().min(1), description: z.string().min(1)}),
  })
  .refine((event) => event.deck !== 'hosted' || event.slug === HOSTED_SLUG, {
    message: `deck 'hosted' renders the ${HOSTED_SLUG} player; give this event a deck`,
    path: ['deck'],
  })

export type Event = z.infer<typeof eventSchema>
export type QrStyle = Event['qr']

export const parseEvents = (list: z.input<typeof eventSchema>[]): Record<string, Event> => {
  const events: Record<string, Event> = {}
  for (const event of list) {
    if (event.slug in events) throw new Error(`duplicate event slug: ${event.slug}`)
    events[event.slug] = eventSchema.parse(event)
  }
  return events
}

/** Every templated event, by slug. Add an event here: docs/events/new-event.md. */
export const events = parseEvents([
  {
    slug: 'sdd-2026',
    name: 'SDD 2026',
    logo: sddLogo,
    brand: {primary: '#c058d2', accent: '#f9d75f', background: '#0d051f'},
    qr: {
      foreground: '#0d051f',
      gradient: '#c058d2',
      background: '#ffffff',
      modules: 'dots',
      corners: 'rounded',
    },
    deck: 'hosted',
    copy: {
      title: 'SDD 2026 · WhoCards',
      description: 'WhoCards conversation game for the SDD workshop',
    },
  },
])

export const eventPath = (slug: string) => `/events/${slug}`

/** The event's page with UTM tags, for every link handed out for it (posters, emails, socials). */
export const eventUtmUrl = (site: string | URL, slug: string, source: string, medium: string) => {
  const url = new URL(eventPath(slug), site)
  url.searchParams.set('utm_source', source)
  url.searchParams.set('utm_medium', medium)
  url.searchParams.set('utm_campaign', slug)
  return url.href
}

export const eventQrUrl = (site: string | URL | undefined, slug: string) => {
  if (!site) throw new Error('astro.config `site` is unset, so the QR has no origin to encode')
  return eventUtmUrl(site, slug, 'poster', 'qr')
}

/** `getStaticPaths` for the routes under `/events/[event]`. */
export const eventPaths = () =>
  Object.values(events).map((event) => ({params: {event: event.slug}, props: {event}}))
