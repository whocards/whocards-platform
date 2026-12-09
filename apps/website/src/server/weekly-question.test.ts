import {pool} from '@whocards/decks'
import {RESEND_UNSUBSCRIBE_URL} from '@whocards/emails'
import {beforeEach, describe, expect, it, vi} from 'vitest'

import {sendWeeklyQuestion, weeklyQuestionPlayUrl} from './weekly-question'

const list = vi.fn<(...args: unknown[]) => Promise<unknown>>()
const create = vi.fn<(...args: unknown[]) => Promise<unknown>>()

const send = (overrides: Partial<Parameters<typeof sendWeeklyQuestion>[0]> = {}) =>
  sendWeeklyQuestion({
    enabled: true,
    context: 'production',
    now: new Date('2026-12-10T12:00:00Z'),
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a fake of the two Broadcast calls used.
    broadcasts: {list, create} as unknown as Parameters<typeof sendWeeklyQuestion>[0]['broadcasts'],
    segmentId: 'nl-seg',
    from: 'WhoCards <hello@example.com>',
    origin: 'https://whocards.cc',
    ...overrides,
  })

beforeEach(() => {
  list.mockReset().mockResolvedValue({data: {data: []}, error: null})
  create.mockReset().mockResolvedValue({data: {id: 'b-1'}, error: null})
})

describe('sendWeeklyQuestion', () => {
  it('sends nothing while the flag is off', async () => {
    expect(await send({enabled: false})).toEqual({status: 'off'})
    expect(list).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it('sends nothing outside production, flag on or not', async () => {
    for (const context of ['deploy-preview', 'branch-deploy', 'dev', undefined]) {
      expect(await send({context})).toEqual({status: 'off'})
    }
    expect(create).not.toHaveBeenCalled()
  })

  it("sends the week's Question once to the newsletter segment, with UTM link and unsubscribe", async () => {
    expect(await send()).toEqual({
      status: 'sent',
      name: 'weekly-question-2026-12-07',
      broadcastId: 'b-1',
    })
    const [payload] = create.mock.calls[0] ?? []
    const playUrl = weeklyQuestionPlayUrl('https://whocards.cc', '2')
    expect(playUrl).toBe(
      'https://whocards.cc/play?lang=en&q=2&utm_source=newsletter&utm_medium=email&utm_campaign=weekly-question'
    )
    expect(payload).toMatchObject({
      name: 'weekly-question-2026-12-07',
      segmentId: 'nl-seg',
      send: true,
      text: expect.stringContaining(pool['2']?.en ?? 'missing'),
      html: expect.stringContaining(RESEND_UNSUBSCRIBE_URL),
    })
    expect(payload).toMatchObject({text: expect.stringContaining(playUrl)})
  })

  it('never sends the same week twice', async () => {
    list.mockResolvedValue({data: {data: [{name: 'weekly-question-2026-12-07'}]}, error: null})
    expect(await send({now: new Date('2026-12-13T23:00:00Z')})).toEqual({
      status: 'already_sent',
      name: 'weekly-question-2026-12-07',
    })
    expect(create).not.toHaveBeenCalled()
  })

  it('sends nothing when it cannot tell whether the week already went out', async () => {
    list.mockResolvedValue({data: null, error: {message: 'rate limited'}})
    await expect(send()).rejects.toThrow('list failed: rate limited')
    expect(create).not.toHaveBeenCalled()
  })
})
