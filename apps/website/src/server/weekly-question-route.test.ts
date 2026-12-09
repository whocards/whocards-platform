import type {APIContext} from 'astro'
import {beforeEach, describe, expect, it, vi} from 'vitest'

const secret = 'a'.repeat(16)
const envMock = {
  STATS_REFRESH_SECRET: secret,
  WEEKLY_QUESTION_SEND: false,
  CONTEXT: 'production',
  RESEND_API_KEY: 're_test',
  RESEND_SEGMENT_NEWSLETTER_ID: 'nl-seg',
  RESEND_FROM_EMAIL: 'WhoCards <hello@example.com>',
}
vi.mock('~env', () => ({env: envMock}))
vi.mock('@whocards/observability', () => ({logError: vi.fn<() => void>()}))
const list = vi.hoisted(() =>
  vi.fn<() => Promise<unknown>>(async () => ({
    data: {object: 'list', has_more: false, data: []},
    error: null,
  }))
)
const create = vi.hoisted(() =>
  vi.fn<() => Promise<unknown>>(async () => ({data: null, error: {message: 'stop here'}}))
)
vi.mock('resend', () => ({
  Resend: class {
    broadcasts = {list, create, send: vi.fn<() => void>(), remove: vi.fn<() => void>()}
  },
}))

const post = async () => {
  const {POST} = await import('../pages/api/newsletter/weekly-question')
  const request = new Request('https://whocards.cc/api/newsletter/weekly-question', {
    method: 'POST',
    headers: {authorization: `Bearer ${secret}`},
  })
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- POST only reads `request`.
  return POST({request} as APIContext)
}

beforeEach(() => {
  list.mockClear()
  create.mockClear()
})

describe('POST /api/newsletter/weekly-question', () => {
  it('touches no Resend Broadcast while WEEKLY_QUESTION_SEND is off', async () => {
    envMock.WEEKLY_QUESTION_SEND = false
    const response = await post()
    expect(await response.json()).toEqual({status: 'off'})
    expect(list).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it('reaches Resend once the flag is on in production', async () => {
    envMock.WEEKLY_QUESTION_SEND = true
    expect((await post()).status).toBe(500)
    expect(create).toHaveBeenCalledOnce()
  })
})
