import type {APIContext} from 'astro'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import type * as Turnstile from '~server/turnstile'
import {CARD_ORDER_PRICES} from '~constants/card-order'

const INTAKE = 'intake@example.com'
const envMock: Record<string, string | undefined> = {
  RESEND_API_KEY: 're_test',
  RESEND_FROM_EMAIL: 'WhoCards <hello@whocards.cc>',
  RESEND_WEBHOOK_SECRET: 'whsec_test',
  TURNSTILE_SECRET_KEY: 'turnstile',
}
vi.mock('~env', () => ({env: envMock}))

type Sent = {to: string | string[]; subject: string; text?: string}
const send = vi.hoisted(() => vi.fn<(email: Sent) => Promise<{error: unknown}>>())
vi.mock('resend', () => ({
  Resend: class {
    emails = {send}
  },
}))
const mocks = vi.hoisted(() => ({
  logError: vi.fn<() => void>(),
  insertUser: vi.fn<() => Promise<{id: number}>>(async () => ({id: 1})),
  insertConsent: vi.fn<() => Promise<void>>(async () => {}),
  createContactSheetRow: vi.fn<() => Promise<Response>>(async () => new Response()),
  sendContactMessage: vi.fn<() => Promise<{error: unknown}>>(async () => ({error: null})),
}))
vi.mock('@whocards/observability', () => ({logError: mocks.logError}))
vi.mock('~server/db', () => ({insertUser: mocks.insertUser, insertConsent: mocks.insertConsent}))
vi.mock('~server/gsheet', () => ({createContactSheetRow: mocks.createContactSheetRow}))
vi.mock('~server/consent-sync', () => ({syncConsentsBestEffort: async () => {}}))
vi.mock('@whocards/emails/contact', () => ({sendContactMessage: mocks.sendContactMessage}))
const offerSettings = vi.hoisted(() => ({enabled: true, price: 129}))
vi.mock('~server/site-settings', () => ({
  getSiteSettings: async () => ({offerPractitionerPack: offerSettings}),
}))
vi.mock('~server/turnstile', async (importOriginal) => ({
  ...(await importOriginal<typeof Turnstile>()),
  verifyTurnstile: async () => ({ok: true}),
}))

// Each form registers its intake send here, so a test can wait for it.
let pending: Promise<unknown>[] = []
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the forms read only waitUntil.
const locals = {
  netlify: {context: {waitUntil: (promise: Promise<unknown>) => pending.push(promise)}},
} as unknown as App.Locals

const intakeSends = async () => {
  await Promise.all(pending)
  return send.mock.calls.map(([email]) => email).filter((email) => email.to === INTAKE)
}

const routes = {
  'translator-signup': () => import('../pages/api/translator-signup'),
  'app-launch-subscribe': () => import('../pages/api/app-launch-subscribe'),
  'newsletter-subscribe': () => import('../pages/api/newsletter-subscribe'),
  'offer-interest': () => import('../pages/api/offer-interest'),
}

const post = async (route: keyof typeof routes, body: Record<string, unknown>) => {
  vi.resetModules()
  const {POST} = await routes[route]()
  const request = new Request(`https://whocards.cc/api/${route}`, {
    method: 'POST',
    body: JSON.stringify({...body, turnstileToken: 'token'}),
  })
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the routes read only these.
  return POST({
    request,
    url: new URL(request.url),
    clientAddress: '127.0.0.1',
    locals,
  } as APIContext)
}

const load = async () => {
  vi.resetModules()
  return {
    ...(await import('./contact')),
    ...(await import('./card-request')),
    ...(await import('~utils/schemas')),
  }
}

const failIntake = () =>
  send.mockImplementation(async ({to}) =>
    to === INTAKE ? {error: {message: 'Resend is down'}} : {error: null}
  )

beforeEach(() => {
  pending = []
  offerSettings.enabled = true
  envMock.INTAKE_EMAIL = INTAKE
  send.mockReset()
  send.mockResolvedValue({error: null})
})

describe('contact', () => {
  const form = {
    name: 'Ann Lee',
    email: 'ann@example.com',
    message: 'The app crashes when I shuffle.\nTwice today.',
    about: 'app-feedback',
    platform: 'ios',
    version: '1.1.0',
  }

  it('sends the copy to hello@ and tamas@ and the intake email, even when the copy fails', async () => {
    const {submitContact, contactMessageSchema} = await load()
    mocks.sendContactMessage.mockResolvedValueOnce({error: {message: 'bounced'}})
    const result = await submitContact(contactMessageSchema.parse(form), locals)
    expect(result.error).toEqual({message: 'bounced'})
    expect(mocks.sendContactMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'WhoCards forms <forms@whocards.cc>',
        to: ['hello@whocards.cc', 'tamas@whocards.cc'],
      })
    )
    expect(await intakeSends()).toEqual([
      expect.objectContaining({
        subject: '[whocards] contact: Ann Lee',
        text: [
          'name: Ann Lee',
          'email: ann@example.com',
          'about: App feedback',
          'platform: ios',
          'version: 1.1.0',
          'message: The app crashes when I shuffle.\nTwice today.',
        ].join('\n'),
      }),
    ])
  })

  it('still succeeds when the intake send fails', async () => {
    const {submitContact, contactMessageSchema} = await load()
    failIntake()
    const result = await submitContact(contactMessageSchema.parse(form), locals)
    expect(result.error).toBeNull()
    expect(await intakeSends()).toHaveLength(1)
    expect(mocks.logError).toHaveBeenCalledOnce()
  })
})

describe('card request', () => {
  const form = {
    privacy: 'on',
    name: 'Dana Levi',
    email: 'dana@example.com',
    quantity: '200',
    phone: '+972 50 000 0000',
    address: '1 Herzl St',
    zip: '6100000',
    city: 'Tel Aviv',
    country: 'IL',
    message: 'For our wedding in March.',
  }

  it('writes the user and sheet rows, then sends one intake email', async () => {
    const {submitCardRequest, cardRequestSchema} = await load()
    await submitCardRequest(cardRequestSchema.parse(form), CARD_ORDER_PRICES, locals)
    expect(mocks.insertUser).toHaveBeenCalledOnce()
    expect(mocks.createContactSheetRow).toHaveBeenCalledOnce()
    const [email] = await intakeSends()
    expect(email.subject).toBe('[whocards] card-request: Dana Levi')
    expect(email.text).toMatch(/^name: Dana Levi\nemail: dana@example.com\n/)
    expect(email.text).toContain('\nquantity: 200\n')
    expect(email.text).toContain('\nzone: world\ntotal: quote\n')
    expect(email.text).not.toContain('privacy')
    expect(email.text).toMatch(/\nmessage: For our wedding in March\.$/)
  })

  it('puts the server-side total for a priced order in the sheet and intake email', async () => {
    const {submitCardRequest, cardRequestSchema} = await load()
    const order = await submitCardRequest(
      cardRequestSchema.parse({...form, quantity: '5', country: 'HU', total: '1'}),
      CARD_ORDER_PRICES,
      locals
    )
    expect(order).toMatchObject({zone: 'eu', total: 128})
    expect(mocks.createContactSheetRow).toHaveBeenCalledWith(
      expect.objectContaining({quantity: 5, zone: 'eu', total: '128 EUR'})
    )
    const [email] = await intakeSends()
    expect(email.text).toContain('\nquantity: 5\n')
    expect(email.text).toContain('\nzone: eu\ntotal: 128 EUR\n')
  })

  it('still succeeds when the intake send fails', async () => {
    const {submitCardRequest, cardRequestSchema} = await load()
    failIntake()
    await expect(
      submitCardRequest(cardRequestSchema.parse(form), CARD_ORDER_PRICES, locals)
    ).resolves.toBeDefined()
    expect(await intakeSends()).toHaveLength(1)
  })
})

describe.each<{
  route: keyof typeof routes
  body: Record<string, unknown>
  subject: string
  text: string
}>([
  {
    route: 'translator-signup',
    body: {email: 'Tom@Example.com', language: 'Hebrew'},
    subject: '[whocards] translator: tom@example.com',
    text: 'email: tom@example.com\nlanguage: Hebrew\nlink: https://app.whocards.cc/admin/people',
  },
  {
    route: 'app-launch-subscribe',
    body: {email: 'tom@example.com', name: 'Tom', newsletter: true, source: 'hero'},
    subject: '[whocards] waitlist: Tom',
    text: 'name: Tom\nemail: tom@example.com\nnewsletter: true\nsource: hero',
  },
  {
    route: 'newsletter-subscribe',
    body: {email: 'tom@example.com'},
    subject: '[whocards] newsletter: tom@example.com',
    text: 'email: tom@example.com',
  },
])('$route', ({route, body, subject, text}) => {
  it('sends one intake email after the signup succeeds', async () => {
    const response = await post(route, body)
    expect(response.status).toBe(200)
    expect(await intakeSends()).toEqual([expect.objectContaining({subject, text})])
  })

  it('still returns its normal success when the intake send fails', async () => {
    failIntake()
    const response = await post(route, body)
    expect(response.status).toBe(200)
    expect(await intakeSends()).toHaveLength(1)
  })

  it('sends no intake email when the signup fails', async () => {
    send.mockResolvedValue({error: {message: 'Resend is down'}})
    const response = await post(route, body)
    expect(response.status).toBe(502)
    expect(await intakeSends()).toEqual([])
  })

  it('sends nothing to intake while INTAKE_EMAIL is unset', async () => {
    envMock.INTAKE_EMAIL = undefined
    const response = await post(route, body)
    expect(response.status).toBe(200)
    expect(await intakeSends()).toEqual([])
    expect(send).toHaveBeenCalledOnce()
  })
})

describe('newsletter-subscribe source', () => {
  it.each([
    [{}, 'footer'],
    [{source: 'play'}, 'play_email_ask'],
  ])('records %o as consent source %s', async (extra, consentSource) => {
    const response = await post('newsletter-subscribe', {email: 'tom@example.com', ...extra})
    expect(response.status).toBe(200)
    expect(mocks.insertConsent).toHaveBeenCalledWith(expect.objectContaining({consentSource}))
  })

  it('refuses a source outside the allow-list', async () => {
    const response = await post('newsletter-subscribe', {email: 'tom@example.com', source: 'x'})
    expect(response.status).toBe(400)
  })
})

describe('offer-interest', () => {
  const body = {offer: 'practitioner-pack', email: 'tom@example.com', note: 'For my group.'}

  it('sends the copy to hello@ and tamas@ and one intake email with the offer and its live price', async () => {
    const response = await post('offer-interest', body)
    expect(response.status).toBe(200)
    expect(mocks.sendContactMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        to: ['hello@whocards.cc', 'tamas@whocards.cc'],
        subject: 'Offer interest: For practitioners',
      })
    )
    expect(await intakeSends()).toEqual([
      expect.objectContaining({
        subject: '[whocards] offer-interest: tom@example.com',
        text: 'email: tom@example.com\noffer: practitioner-pack\nprice: 129 EUR\nmessage: For my group.',
      }),
    ])
  })

  it('refuses an offer that is switched off or unknown', async () => {
    offerSettings.enabled = false
    expect((await post('offer-interest', body)).status).toBe(404)
    expect((await post('offer-interest', {...body, offer: 'x'})).status).toBe(400)
    expect(mocks.sendContactMessage).not.toHaveBeenCalled()
  })
})
