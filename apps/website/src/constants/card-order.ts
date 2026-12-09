// The only place a Card deck price or shipping cost lives. Amounts in EUR.
// Draft values: the owner confirms them on the PR.
export const DECK_PRICE = 29
export const VOLUME_DECK_PRICE = 24
export const VOLUME_FROM = 5
// From this many decks the price is quoted by email.
export const QUOTE_FROM = 10

export const SHIPPING = {eu: 8, uk: 12, us: 15, world: 18} as const

export type ShippingZone = keyof typeof SHIPPING

export const ZONE_NAMES: Record<ShippingZone, string> = {
  eu: 'the EU',
  uk: 'the UK',
  us: 'the US',
  world: 'the rest of the world',
}

// prettier-ignore
const EU = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK',
])

export const shippingZone = (country: string): ShippingZone => {
  if (EU.has(country)) return 'eu'
  if (country === 'GB') return 'uk'
  if (country === 'US') return 'us'
  return 'world'
}

// `country` is an ISO code; from QUOTE_FROM decks the price is quoted, so no total.
export const orderTotal = (quantity: number, country: string) => {
  const zone = shippingZone(country)
  if (quantity >= QUOTE_FROM) return {zone, total: null}
  const decks = quantity * (quantity >= VOLUME_FROM ? VOLUME_DECK_PRICE : DECK_PRICE)
  const shipping = SHIPPING[zone]
  return {zone, decks, shipping, total: decks + shipping}
}

const deckCount = (quantity: number) => (quantity === 1 ? '1 deck' : `${quantity} decks`)

export const orderSummary = (quantity: number, country: string) => {
  if (!Number.isInteger(quantity) || quantity < 1) return 'Enter how many decks you need.'
  const order = orderTotal(quantity, country)
  if (order.total === null) return `${deckCount(quantity)}: we will email you a quote.`
  if (!country)
    return `${deckCount(quantity)}: ${order.decks} EUR. Choose a country to see your total.`
  return `Total: ${order.total} EUR (${order.decks} EUR for ${deckCount(quantity)}, ${order.shipping} EUR shipping to ${ZONE_NAMES[order.zone]})`
}
