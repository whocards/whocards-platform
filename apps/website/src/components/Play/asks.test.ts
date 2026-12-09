import {describe, expect, it} from 'vitest'

import {appAsk, appAskTarget, emailAsk} from './asks'

const memoryStorage = () => {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

const blocked = {
  getItem: () => {
    throw new Error('SecurityError')
  },
  setItem: () => {
    throw new Error('SecurityError')
  },
}

describe.each([
  ['emailAsk', emailAsk, 3],
  ['appAsk', appAsk, 8],
])('%s', (_, ask, after) => {
  it(`waits for distinct question ${after}`, () => {
    const storage = memoryStorage()
    expect(ask.shouldAsk(1, after, () => storage)).toBe(false)
    expect(ask.shouldAsk(after - 1, after, () => storage)).toBe(false)
    expect(ask.shouldAsk(after, after, () => storage)).toBe(true)
  })

  it('asks again after one decline, never after two', () => {
    const storage = memoryStorage()
    ask.recordDecline(() => storage)
    expect(ask.shouldAsk(after, after, () => storage)).toBe(true)
    ask.recordDecline(() => storage)
    expect(ask.shouldAsk(after, after, () => storage)).toBe(false)
    expect(ask.shouldAsk(50, after, () => storage)).toBe(false)
  })

  it('never asks a device that took it up', () => {
    const storage = memoryStorage()
    ask.recordDone(() => storage)
    expect(ask.shouldAsk(after, after, () => storage)).toBe(false)
  })

  it('never asks when storage is blocked', () => {
    expect(ask.shouldAsk(after, after, blocked.getItem)).toBe(false)
    expect(ask.shouldAsk(after, after, () => blocked)).toBe(false)
    expect(() => ask.recordDecline(() => blocked)).not.toThrow()
  })

  it('never asks when storage is read-only', () => {
    const readOnly = {...memoryStorage(), setItem: blocked.setItem}
    expect(ask.shouldAsk(after, after, () => readOnly)).toBe(false)
  })

  it('treats a corrupt stored value as blocked', () => {
    const storage = memoryStorage()
    storage.setItem(ask.storageKey, '{not json')
    expect(ask.shouldAsk(after, after, () => storage)).toBe(false)
  })
})

it('keeps each ask’s declines apart', () => {
  const storage = memoryStorage()
  emailAsk.recordDecline(() => storage)
  emailAsk.recordDecline(() => storage)
  expect(emailAsk.shouldAsk(8, 3, () => storage)).toBe(false)
  expect(appAsk.shouldAsk(8, 8, () => storage)).toBe(true)
})

const device = (userAgent: string, maxTouchPoints = 5) => ({userAgent, maxTouchPoints})

describe('appAskTarget', () => {
  const links = {
    ios: 'https://apps.example/ios',
    android: '/android-testers?utm_medium=play',
    androidInTesting: true,
  }
  const ANDROID =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'
  const IOS_SAFARI =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1'
  const IOS_CHROME =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 CriOS/131.0 Mobile/15E148 Safari/604.1'
  const IOS_IN_APP =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0'
  const DESKTOP =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'

  it('sends Android to its link', () => {
    expect(appAskTarget(device(ANDROID), links)).toEqual({
      platform: 'android',
      href: links.android,
      joinTest: true,
    })
  })

  it('sends iPhone browsers without the Smart App Banner to the App Store', () => {
    expect(appAskTarget(device(IOS_CHROME), links)).toEqual({
      platform: 'ios',
      href: links.ios,
      joinTest: false,
    })
    expect(appAskTarget(device(IOS_IN_APP), links)).toEqual({
      platform: 'ios',
      href: links.ios,
      joinTest: false,
    })
  })

  it('leaves iOS Safari to the Smart App Banner', () => {
    expect(appAskTarget(device(IOS_SAFARI), links)).toBeNull()
  })

  it('skips iOS until the App Store listing is live', () => {
    expect(appAskTarget(device(IOS_CHROME), {...links, ios: undefined})).toBeNull()
  })

  it('never asks on desktop', () => {
    expect(appAskTarget(device(DESKTOP, 0), links)).toBeNull()
  })
})
