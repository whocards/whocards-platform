import {beforeEach, describe, expect, it, vi} from 'vitest'

const envMock: {INTAKE_EMAIL?: string; RESEND_API_KEY: string; RESEND_FROM_EMAIL: string} = {
  RESEND_API_KEY: 're_test',
  RESEND_FROM_EMAIL: 'WhoCards <hello@whocards.cc>',
}
vi.mock('~env', () => ({env: envMock}))
const send = vi.hoisted(() =>
  vi.fn<(email: Record<string, unknown>) => Promise<{error: unknown}>>(async () => ({error: null}))
)
vi.mock('resend', () => ({
  Resend: class {
    emails = {send}
  },
}))
const logError = vi.hoisted(() => vi.fn<() => void>())
vi.mock('@whocards/observability', () => ({logError}))

const load = async () => {
  vi.resetModules()
  return import('./intake')
}

beforeEach(() => {
  envMock.INTAKE_EMAIL = 'intake@example.com'
  send.mockReset()
  send.mockResolvedValue({error: null})
})

describe('intakeEmail', () => {
  it('puts name and email first, link next to last and message last, dropping empty fields', async () => {
    const {intakeEmail} = await load()
    expect(
      intakeEmail('card-request', {
        message: 'We play every Friday.\nCould you make decks for our wedding?',
        link: 'https://example.com/admin',
        quantity: 200,
        organization: '',
        region: undefined,
        email: 'dana@example.com',
        name: 'Dana Levi',
      })
    ).toEqual({
      subject: '[whocards] card-request: Dana Levi',
      text: [
        'name: Dana Levi',
        'email: dana@example.com',
        'quantity: 200',
        'link: https://example.com/admin',
        'message: We play every Friday.\nCould you make decks for our wedding?',
      ].join('\n'),
    })
  })

  it('names the email in the subject when there is no name, and keeps other fields on one line', async () => {
    const {intakeEmail} = await load()
    expect(intakeEmail('newsletter', {email: 'ann@example.com', name: ' ', note: 'a\nb'})).toEqual({
      subject: '[whocards] newsletter: ann@example.com',
      text: 'email: ann@example.com\nnote: a b',
    })
  })
})

describe('notifyIntake', () => {
  it('sends one plain-text email from the Resend sender to INTAKE_EMAIL', async () => {
    const {notifyIntake} = await load()
    await notifyIntake('newsletter', {email: 'ann@example.com'})
    expect(send).toHaveBeenCalledExactlyOnceWith({
      from: 'WhoCards <hello@whocards.cc>',
      to: 'intake@example.com',
      subject: '[whocards] newsletter: ann@example.com',
      text: 'email: ann@example.com',
    })
  })

  it('sends nothing while INTAKE_EMAIL is unset', async () => {
    envMock.INTAKE_EMAIL = undefined
    const {notifyIntake} = await load()
    await notifyIntake('contact', {email: 'ann@example.com'})
    expect(send).not.toHaveBeenCalled()
  })

  it('logs a Resend error or throw and still resolves', async () => {
    const {notifyIntake} = await load()
    send.mockResolvedValueOnce({error: {message: 'domain not verified'}})
    await expect(notifyIntake('contact', {email: 'ann@example.com'})).resolves.toBeUndefined()
    send.mockRejectedValueOnce(new Error('network'))
    await expect(notifyIntake('contact', {email: 'ann@example.com'})).resolves.toBeUndefined()
    expect(logError).toHaveBeenCalledTimes(2)
  })

  it("hands the send to Netlify's waitUntil so the function outlives the response", async () => {
    const {notifyIntake} = await load()
    const waitUntil = vi.fn<(promise: Promise<unknown>) => void>()
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- notifyIntake reads only waitUntil.
    const locals = {netlify: {context: {waitUntil}}} as unknown as App.Locals
    const sent = notifyIntake('waitlist', {email: 'ann@example.com'}, locals)
    expect(waitUntil).toHaveBeenCalledExactlyOnceWith(sent)
    await sent
  })
})
