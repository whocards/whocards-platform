import {beforeEach, describe, expect, it, vi} from 'vitest'
import {eventRequestSchema} from '~utils/schemas'
import {submitEventRequest} from './contact'

vi.mock('~env', () => ({
  env: {RESEND_API_KEY: 're_test', RESEND_FROM_EMAIL: 'WhoCards <hello@whocards.cc>'},
}))
const send = vi.hoisted(() =>
  vi.fn<(email: unknown) => Promise<{data: {id: string}; error: null}>>(async () => ({
    data: {id: 'email_1'},
    error: null,
  }))
)
vi.mock('resend', () => ({
  Resend: class {
    emails = {send}
  },
}))

const form = {
  name: 'Ann Lee',
  email: 'ann@example.com',
  organization: 'Example Fest',
  event: 'Example Fest 2027',
  date: 'June 2027',
  attendance: '400',
  message: 'Three days, outdoors.',
  'cf-turnstile-response': 'token',
}

beforeEach(() => send.mockClear())

describe('event request', () => {
  it('sends the request to the team inbox with the event in the subject', async () => {
    const result = await submitEventRequest(eventRequestSchema.parse(form))
    expect(result.error).toBeNull()
    expect(send).toHaveBeenCalledOnce()
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'WhoCards forms <forms@whocards.cc>',
        to: ['hello@whocards.cc', 'tamas@whocards.cc'],
        replyTo: 'ann@example.com',
        subject: 'Event request: Example Fest 2027',
        text: expect.stringContaining(
          'Organisation: Example Fest\nEvent: Example Fest 2027\nDate: June 2027\nAttendance: 400\n\nThree days, outdoors.'
        ),
      })
    )
  })

  it('needs a name, a valid email and the event name; the rest is optional', () => {
    const parsed = eventRequestSchema.safeParse({name: 'A', email: 'nope', event: ''})
    expect(parsed.success).toBe(false)
    expect(parsed.error?.issues.map((issue) => issue.path[0]).toSorted()).toEqual([
      'email',
      'event',
      'name',
    ])
    expect(
      eventRequestSchema.parse({name: 'Ann', email: 'ann@example.com', event: 'Fest'})
    ).toEqual({
      name: 'Ann',
      email: 'ann@example.com',
      event: 'Fest',
      organization: '',
      date: '',
      attendance: '',
      message: '',
    })
  })
})
