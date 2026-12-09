import type {SiteSettings} from './site-settings'

// Offers shown with a price and a "tell me when" button; nothing is sold yet.
// Copy and placement live here; whether each shows, and its price, are Site settings.

export type OfferSurface = 'request-cards' | 'events'

export const OFFERS = [
  {
    id: 'practitioner-pack',
    setting: 'offerPractitionerPack',
    title: 'For practitioners',
    pitch:
      'Five decks and a printable session guide, for therapists, counsellors and recovery groups.',
    priceFrom: false,
    surfaces: ['request-cards'],
  },
  {
    id: 'event-game',
    setting: 'offerEventGame',
    title: 'A Hosted Game for your event',
    pitch:
      'We run a WhoCards Hosted Game at your conference, retreat or offsite, for up to 100 people.',
    priceFrom: false,
    surfaces: ['events'],
  },
  {
    id: 'custom-deck',
    setting: 'offerCustomDeck',
    title: 'Decks with your name on them',
    pitch: 'A printed Deck made with you and branded for your organisation, from 100 decks.',
    priceFrom: true,
    surfaces: ['request-cards', 'events'],
  },
] as const satisfies readonly {
  id: string
  setting: string
  title: string
  pitch: string
  priceFrom: boolean
  surfaces: readonly OfferSurface[]
}[]

export type OfferId = (typeof OFFERS)[number]['id']
export type ShownOffer = (typeof OFFERS)[number] & {price: number}

export const OFFER_IDS = OFFERS.map((offer) => offer.id)

/** The switched-on offers for one page, each with its live price. */
export const offersFor = (surface: OfferSurface, settings: SiteSettings): ShownOffer[] =>
  OFFERS.filter(
    (offer) =>
      (offer.surfaces as readonly OfferSurface[]).includes(surface) &&
      settings[offer.setting].enabled
  ).map((offer) => ({...offer, price: settings[offer.setting].price}))
