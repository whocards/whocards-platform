import {describe, expect, it, vi} from 'vitest'

import {
  detectTesterPlatform,
  getTrafficSource,
  GROUP_CLICKED_STORAGE_KEY,
  wireAndroidTesterFunnel,
} from './android-testers-funnel'
import type {FunnelElement, FunnelRoot} from './android-testers-funnel'

type CaptureMock = (event: string, properties?: Record<string, unknown>) => void

class FakeElement implements FunnelElement {
  dataset: Record<string, string | undefined> = {}
  textContent: string | null = ''
  private listeners = new Map<string, Array<() => void>>()

  addEventListener(event: 'click', listener: () => void): void {
    const list = this.listeners.get(event) ?? []
    list.push(listener)
    this.listeners.set(event, list)
  }

  click(): void {
    for (const listener of this.listeners.get('click') ?? []) listener()
  }
}

function createFakeDom() {
  const elements: Record<string, FakeElement> = {
    '[data-android-tester-steps]': new FakeElement(),
    '[data-step-badge="group"]': new FakeElement(),
    '[data-step-badge="opt-in"]': new FakeElement(),
    '[data-android-tester-hint]': new FakeElement(),
    '[data-android-tester-action="group"]': new FakeElement(),
    '[data-android-tester-action="opt-in"]': new FakeElement(),
    '[data-android-tester-action="feedback"]': new FakeElement(),
  }
  const root: FunnelRoot = {
    querySelector: (selector: string) => elements[selector] ?? null,
  }
  return {elements, root}
}

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('detectTesterPlatform', () => {
  it('detects android, ios, and desktop user agents', () => {
    expect(
      detectTesterPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124')
    ).toBe('android')
    expect(
      detectTesterPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148')
    ).toBe('ios')
    expect(detectTesterPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('desktop')
  })
})

describe('getTrafficSource', () => {
  it('returns utm_source when present and falls back to direct', () => {
    expect(getTrafficSource('?utm_source=whatsapp&utm_campaign=beta')).toBe('whatsapp')
    expect(getTrafficSource('')).toBe('direct')
  })
})

describe('wireAndroidTesterFunnel', () => {
  it('tracks page view and transitions from Step 1 to Step 2 when the group link is clicked', () => {
    const {elements, root} = createFakeDom()
    const storage = createMemoryStorage()
    const capture = vi.fn<CaptureMock>()

    wireAndroidTesterFunnel({
      page: 'android-testers',
      root,
      storage,
      capture,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/124 Mobile',
      search: '?utm_source=email',
    })

    expect(elements['[data-android-tester-steps]'].dataset.step).toBe('group')
    expect(elements['[data-step-badge="group"]'].textContent).toBe('Step 1')
    expect(elements['[data-step-badge="opt-in"]'].textContent).toBe('Step 2 · after Step 1')
    expect(capture).toHaveBeenCalledWith('android_tester_page_viewed', {
      page: 'android-testers',
      platform: 'android',
      source: 'email',
    })

    elements['[data-android-tester-action="group"]'].click()

    expect(elements['[data-android-tester-steps]'].dataset.step).toBe('opt-in')
    expect(elements['[data-step-badge="group"]'].textContent).toBe('Opened')
    expect(elements['[data-step-badge="opt-in"]'].textContent).toBe('Next · Step 2')
    expect(storage.getItem(GROUP_CLICKED_STORAGE_KEY)).toBe('1')
    expect(capture).toHaveBeenCalledWith('android_tester_group_clicked', {
      page: 'android-testers',
      platform: 'android',
      click_count: 1,
    })

    // Second tap on group increments click_count so double-tap loops stay visible in PostHog.
    elements['[data-android-tester-action="group"]'].click()
    expect(capture).toHaveBeenCalledWith('android_tester_group_clicked', {
      page: 'android-testers',
      platform: 'android',
      click_count: 2,
    })

    elements['[data-android-tester-action="opt-in"]'].click()
    expect(capture).toHaveBeenCalledWith('android_tester_opt_in_clicked', {
      page: 'android-testers',
      platform: 'android',
      group_clicked_first: true,
      click_count: 1,
    })
  })

  it('records group_clicked_first=false when a visitor skips Step 1', () => {
    const {elements, root} = createFakeDom()
    const storage = createMemoryStorage()
    const capture = vi.fn<CaptureMock>()

    wireAndroidTesterFunnel({
      page: 'android-testers-birthday-present',
      root,
      storage,
      capture,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/124 Mobile',
      search: '',
    })

    elements['[data-android-tester-action="opt-in"]'].click()

    expect(capture).toHaveBeenCalledWith('android_tester_opt_in_clicked', {
      page: 'android-testers-birthday-present',
      platform: 'android',
      group_clicked_first: false,
      click_count: 1,
    })
  })

  it('restores Step 2 highlight when returning in the same session and tracks feedback clicks', () => {
    const {elements, root} = createFakeDom()
    const storage = createMemoryStorage({[GROUP_CLICKED_STORAGE_KEY]: '1'})
    const capture = vi.fn<CaptureMock>()

    wireAndroidTesterFunnel({
      page: 'android-testers',
      root,
      storage,
      capture,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/124 Mobile',
      search: '',
    })

    expect(elements['[data-android-tester-steps]'].dataset.step).toBe('opt-in')

    elements['[data-android-tester-action="feedback"]'].click()
    expect(capture).toHaveBeenCalledWith('android_tester_feedback_clicked', {
      page: 'android-testers',
      platform: 'android',
    })
  })
})
