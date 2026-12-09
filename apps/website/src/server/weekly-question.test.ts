import {pool} from '@whocards/decks'
import {RESEND_UNSUBSCRIBE_URL} from '@whocards/emails'
import {describe, expect, it} from 'vitest'

import {sendWeeklyQuestion, weeklyQuestionPlayUrl} from './weekly-question'

type Row = {
  id: string
  name: string
  status: string
  created_at: string
  html?: string
  text?: string
}
type Options = Parameters<typeof sendWeeklyQuestion>[0]

const NAME = 'weekly-question-2026-12-07'

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

/** An in-memory Resend Broadcasts API: newest first, 100-per-page cursor paging, like the real list. */
function fakeBroadcasts(seed: Row[] = []) {
  const rows = [...seed]
  let clock = 0
  const sent: string[] = []
  const created: Row[] = []
  const api = {
    failListAfter: undefined as string | undefined,
    sent,
    created,
    rows,
    async list({limit = 100, after}: {limit?: number; after?: string} = {}) {
      await tick()
      if (after && after === api.failListAfter)
        return {data: null, error: {message: 'rate limited'}}
      const newest = rows.toReversed()
      const start = after ? newest.findIndex((r) => r.id === after) + 1 : 0
      const data = newest.slice(start, start + limit)
      return {data: {object: 'list', has_more: start + limit < newest.length, data}, error: null}
    },
    async create(payload: {name: string; html: string; text: string}) {
      await tick()
      const row = {
        id: `b-${rows.length + 1}`,
        name: payload.name,
        status: 'draft',
        created_at: `2026-12-10T12:00:00.${String(clock++).padStart(3, '0')}Z`,
        html: payload.html,
        text: payload.text,
      }
      rows.push(row)
      created.push(row)
      return {data: {id: row.id}, error: null}
    },
    async send(id: string) {
      await tick()
      const row = rows.find((r) => r.id === id)
      if (row) row.status = 'queued'
      sent.push(id)
      return {data: {id}, error: null}
    },
    async remove(id: string) {
      await tick()
      rows.splice(
        rows.findIndex((r) => r.id === id),
        1
      )
      return {data: {id, object: 'broadcast', deleted: true}, error: null}
    },
  }
  return api
}

const send = (broadcasts: ReturnType<typeof fakeBroadcasts>, overrides: Partial<Options> = {}) =>
  sendWeeklyQuestion({
    enabled: true,
    context: 'production',
    now: new Date('2026-12-10T12:00:00Z'),
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- an in-memory fake of the four Broadcast calls used.
    broadcasts: broadcasts as unknown as Options['broadcasts'],
    segmentId: 'nl-seg',
    from: 'WhoCards <hello@example.com>',
    origin: 'https://whocards.cc',
    ...overrides,
  })

const old = (i: number, name = `weekly-question-old-${i}`, status = 'sent'): Row => ({
  id: `old-${i}`,
  name,
  status,
  created_at: `2025-01-01T00:00:00.${String(i).padStart(3, '0')}Z`,
})

describe('sendWeeklyQuestion', () => {
  it('sends nothing while the flag is off', async () => {
    const broadcasts = fakeBroadcasts()
    expect(await send(broadcasts, {enabled: false})).toEqual({status: 'off'})
    expect(broadcasts.created).toEqual([])
  })

  it('sends nothing outside production, flag on or not', async () => {
    const broadcasts = fakeBroadcasts()
    for (const context of ['deploy-preview', 'branch-deploy', 'dev', undefined]) {
      expect(await send(broadcasts, {context})).toEqual({status: 'off'})
    }
    expect(broadcasts.created).toEqual([])
  })

  it("sends the week's Question once, with the UTM link and the unsubscribe link", async () => {
    const broadcasts = fakeBroadcasts()
    expect(await send(broadcasts)).toEqual({status: 'sent', name: NAME, broadcastId: 'b-1'})
    const playUrl = weeklyQuestionPlayUrl('https://whocards.cc', '2')
    expect(playUrl).toBe(
      'https://whocards.cc/play?lang=en&q=2&utm_source=newsletter&utm_medium=email&utm_campaign=weekly-question'
    )
    const [draft] = broadcasts.created
    expect(draft?.text).toContain(pool['2']?.en)
    expect(draft?.text).toContain(playUrl)
    expect(draft?.html).toContain(RESEND_UNSUBSCRIBE_URL)
    expect(broadcasts.sent).toEqual(['b-1'])
  })

  it('never sends the same week twice', async () => {
    const broadcasts = fakeBroadcasts()
    await send(broadcasts)
    expect(await send(broadcasts, {now: new Date('2026-12-13T23:00:00Z')})).toEqual({
      status: 'already_sent',
      name: NAME,
    })
    expect(broadcasts.sent).toEqual(['b-1'])
  })

  it('sends once when two runs overlap, and cleans up the losing draft', async () => {
    const broadcasts = fakeBroadcasts()
    const results = await Promise.all([send(broadcasts), send(broadcasts), send(broadcasts)])
    expect(results.filter((r) => r.status === 'sent')).toHaveLength(1)
    expect(broadcasts.created).toHaveLength(3)
    expect(broadcasts.sent).toHaveLength(1)
    expect(broadcasts.rows.filter((r) => r.name === NAME)).toEqual([
      expect.objectContaining({status: 'queued'}),
    ])
  })

  it("finds this week's Broadcast past the first page of the list", async () => {
    const seed = Array.from({length: 150}, (_, i) => (i === 10 ? old(i, NAME) : old(i)))
    const broadcasts = fakeBroadcasts(seed)
    expect(await send(broadcasts)).toEqual({status: 'already_sent', name: NAME})
    expect(broadcasts.created).toEqual([])
  })

  it('sends nothing when a later page of the list fails', async () => {
    const broadcasts = fakeBroadcasts(Array.from({length: 150}, (_, i) => old(i)))
    broadcasts.failListAfter = 'old-50'
    await expect(send(broadcasts)).rejects.toThrow('list failed: rate limited')
    expect(broadcasts.created).toEqual([])
    expect(broadcasts.sent).toEqual([])
  })
})
