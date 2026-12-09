import {afterEach, describe, expect, it, vi} from 'vitest'

import run from '../../netlify/functions/weekly-question.mts'

const fetchMock = vi.fn<typeof fetch>(async () => new Response('{"status":"off"}'))
vi.stubGlobal('fetch', fetchMock)
vi.spyOn(console, 'log').mockImplementation(() => {})

afterEach(() => {
  fetchMock.mockClear()
  vi.unstubAllEnvs()
})

describe('weekly-question scheduled function', () => {
  it.each(['true', '1', 'yes', 'on'])('calls the route when the flag is %s', async (flag) => {
    vi.stubEnv('WEEKLY_QUESTION_SEND', flag)
    vi.stubEnv('STATS_REFRESH_SECRET', 'a'.repeat(16))
    vi.stubEnv('URL', 'https://whocards.cc')
    await run()
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it.each([undefined, '', 'false', '0', 'nonsense'])('skips when the flag is %s', async (flag) => {
    vi.stubEnv('WEEKLY_QUESTION_SEND', flag)
    vi.stubEnv('STATS_REFRESH_SECRET', 'a'.repeat(16))
    await run()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
