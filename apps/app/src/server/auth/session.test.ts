import {afterEach, beforeEach, expect, it, vi} from 'vitest'

const getSession = vi.hoisted(() => vi.fn<() => Promise<unknown>>())

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({handler: (fn: () => unknown) => fn}),
}))
vi.mock('@tanstack/react-start/server', () => ({getRequest: () => ({headers: new Headers()})}))
vi.mock('./auth', () => ({auth: {api: {getSession}}}))
vi.mock('./bootstrap', () => ({
  ensureMembership: () => Promise.resolve({organizationId: 'org', role: 'admin'}),
}))

const session = {user: {id: 'u1', email: 'admin@example.test', name: 'Admin'}}

beforeEach(() => {
  vi.resetModules()
  getSession.mockReset().mockResolvedValue(session)
})
afterEach(() => vi.unstubAllGlobals())

it('asks the server every time outside the browser', async () => {
  const {getRecentMember} = await import('./session')
  await getRecentMember(0)
  await getRecentMember(1)
  expect(getSession).toHaveBeenCalledTimes(2)
})

it('reuses a signed-in member for a minute in the browser, then asks again', async () => {
  vi.stubGlobal('window', {})
  const {getRecentMember} = await import('./session')
  await getRecentMember(0)
  expect((await getRecentMember(59_000))?.user.id).toBe('u1')
  expect(getSession).toHaveBeenCalledTimes(1)
  await getRecentMember(60_000)
  expect(getSession).toHaveBeenCalledTimes(2)
})

it('never reuses a signed-out answer', async () => {
  vi.stubGlobal('window', {})
  getSession.mockResolvedValue(null)
  const {getRecentMember} = await import('./session')
  expect(await getRecentMember(0)).toBeNull()
  await getRecentMember(1)
  expect(getSession).toHaveBeenCalledTimes(2)
})
