// The only place a Card deck price or shipping cost lives. Amounts in EUR.
// Draft values: the owner confirms them on the PR.
export const DECK_PRICES: Readonly<Record<number, number>> = {1: 29, 5: 110}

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

export const isDeckQuantity = (quantity: number) =>
  quantity in DECK_PRICES || quantity >= QUOTE_FROM

// `country` is an ISO code; a quantity without a set price gets a quote, so no total.
export const orderTotal = (quantity: number, country: string) => {
  const zone = shippingZone(country)
  const decks = DECK_PRICES[quantity]
  if (decks === undefined) return {zone, total: null}
  const shipping = SHIPPING[zone]
  return {zone, decks, shipping, total: decks + shipping}
}

export const orderSummary = (quantity: number, country: string) => {
  const order = orderTotal(quantity, country)
  if (order.total === null) return `${quantity} decks: we will email you a quote.`
  if (!country) return `Decks: ${order.decks} EUR. Choose a country to see your total.`
  return `Total: ${order.total} EUR (${order.decks} EUR decks, ${order.shipping} EUR shipping to ${ZONE_NAMES[order.zone]})`
}
