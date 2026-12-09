import {describe, expect, it} from 'vitest'

import {
  EMAIL_ASK_STORAGE_KEY,
  recordEmailAskDecline,
  recordEmailAskSignup,
  shouldAskForEmail,
} from './email-ask'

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

describe('shouldAskForEmail', () => {
  it('waits for the 3rd distinct question', () => {
    const storage = memoryStorage()
    expect(shouldAskForEmail(1, () => storage)).toBe(false)
    expect(shouldAskForEmail(2, () => storage)).toBe(false)
    expect(shouldAskForEmail(3, () => storage)).toBe(true)
  })

  it('asks again after one decline, never after two', () => {
    const storage = memoryStorage()
    recordEmailAskDecline(() => storage)
    expect(shouldAskForEmail(3, () => storage)).toBe(true)
    recordEmailAskDecline(() => storage)
    expect(shouldAskForEmail(3, () => storage)).toBe(false)
    expect(shouldAskForEmail(50, () => storage)).toBe(false)
  })

  it('never asks a device that signed up', () => {
    const storage = memoryStorage()
    recordEmailAskSignup(() => storage)
    expect(shouldAskForEmail(3, () => storage)).toBe(false)
  })

  it('never asks when storage is blocked', () => {
    expect(shouldAskForEmail(3, blocked.getItem)).toBe(false)
    expect(shouldAskForEmail(3, () => blocked)).toBe(false)
    expect(() => recordEmailAskDecline(() => blocked)).not.toThrow()
  })

  it('never asks when storage is read-only', () => {
    const readOnly = {...memoryStorage(), setItem: blocked.setItem}
    expect(shouldAskForEmail(3, () => readOnly)).toBe(false)
  })

  it('treats a corrupt stored value as blocked', () => {
    const storage = memoryStorage()
    storage.setItem(EMAIL_ASK_STORAGE_KEY, '{not json')
    expect(shouldAskForEmail(3, () => storage)).toBe(false)
  })
})
