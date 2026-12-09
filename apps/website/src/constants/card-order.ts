// Default Card deck prices and shipping costs, in EUR; the live ones are the `cardOrderPrices`
// site setting, edited in the app. Every price passes through orderTotal below.
export const CARD_ORDER_PRICES = {
  deckPrice: 29,
  volumeDeckPrice: 24,
  volumeFrom: 5,
  // From this many decks the price is quoted by email.
  quoteFrom: 10,
  shipping: {eu: 8, uk: 12, us: 15, world: 18},
}

export type CardOrderPrices = typeof CARD_ORDER_PRICES
export type ShippingZone = keyof CardOrderPrices['shipping']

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

// `country` is an ISO code; from `quoteFrom` decks the price is quoted, so no total.
export const orderTotal = (quantity: number, country: string, prices = CARD_ORDER_PRICES) => {
  const zone = shippingZone(country)
  if (quantity >= prices.quoteFrom) return {zone, total: null}
  const decks =
    quantity * (quantity >= prices.volumeFrom ? prices.volumeDeckPrice : prices.deckPrice)
  const shipping = prices.shipping[zone]
  return {zone, decks, shipping, total: decks + shipping}
}

const deckCount = (quantity: number) => (quantity === 1 ? '1 deck' : `${quantity} decks`)

export const orderSummary = (quantity: number, country: string, prices = CARD_ORDER_PRICES) => {
  if (!Number.isInteger(quantity) || quantity < 1) return 'Enter how many decks you need.'
  const order = orderTotal(quantity, country, prices)
  if (order.total === null) return `${deckCount(quantity)}: we will email you a quote.`
  if (!country)
    return `${deckCount(quantity)}: ${order.decks} EUR. Choose a country to see your total.`
  return `Total: ${order.total} EUR (${order.decks} EUR for ${deckCount(quantity)}, ${order.shipping} EUR shipping to ${ZONE_NAMES[order.zone]})`
}
