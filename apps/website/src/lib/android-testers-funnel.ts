export type AndroidTesterPage = 'android-testers'
export type TesterPlatform = 'android' | 'ios' | 'desktop'

export const GROUP_CLICKED_STORAGE_KEY = 'whocards:android_tester_group_clicked'

type CaptureFn = (event: string, properties?: Record<string, unknown>) => void

export type FunnelElement = {
  dataset: Record<string, string | undefined>
  textContent: string | null
  addEventListener: (event: 'click', listener: () => void) => void
}

export type FunnelRoot = {
  querySelector: (selector: string) => FunnelElement | null
}

export type FunnelDeps = {
  root?: FunnelRoot
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
  capture?: CaptureFn
  userAgent?: string
  search?: string
  page: AndroidTesterPage
}

export function detectTesterPlatform(userAgent: string): TesterPlatform {
  if (/android/i.test(userAgent)) return 'android'
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios'
  return 'desktop'
}

export function getTrafficSource(search: string): string {
  const params = new URLSearchParams(search)
  return params.get('utm_source') ?? 'direct'
}

function getDefaultStorage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

function readGroupClicked(storage: Pick<Storage, 'getItem'> | null | undefined): boolean {
  try {
    return storage?.getItem(GROUP_CLICKED_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function writeGroupClicked(storage: Pick<Storage, 'setItem'> | null | undefined): void {
  try {
    storage?.setItem(GROUP_CLICKED_STORAGE_KEY, '1')
  } catch {
    // Private browsing or disabled storage — still works in-memory for this visit.
  }
}

function applyStepState(root: FunnelRoot, groupClicked: boolean): void {
  const container = root.querySelector('[data-android-tester-steps]')
  if (container) {
    container.dataset.step = groupClicked ? 'opt-in' : 'group'
  }

  const groupBadge = root.querySelector('[data-step-badge="group"]')
  if (groupBadge) {
    groupBadge.textContent = groupClicked ? 'Opened' : 'Step 1'
  }

  const optInBadge = root.querySelector('[data-step-badge="opt-in"]')
  if (optInBadge) {
    optInBadge.textContent = groupClicked ? 'Next · Step 2' : 'Step 2 · after Step 1'
  }

  const hint = root.querySelector('[data-android-tester-hint]')
  if (hint) {
    hint.textContent = groupClicked
      ? 'Joined the group? Now tap Step 2 and choose “Become a tester”.'
      : 'Start with Step 1, then come back here for Step 2. Use the same Google account for both.'
  }
}

/**
 * Wires the two-step Android tester CTA flow and PostHog funnel events on /android-testers.
 */
export function wireAndroidTesterFunnel(deps: FunnelDeps): void {
  const root: FunnelRoot = deps.root ?? {
    querySelector: (selector) => document.querySelector<HTMLElement>(selector),
  }
  const storage = deps.storage !== undefined ? deps.storage : getDefaultStorage()
  const capture: CaptureFn =
    deps.capture ?? ((event, props) => window.posthog?.capture(event, props))
  const platform = detectTesterPlatform(deps.userAgent ?? navigator.userAgent)
  const source = getTrafficSource(deps.search ?? window.location.search)

  let groupClicked = readGroupClicked(storage)
  let groupClickCount = 0
  let optInClickCount = 0

  applyStepState(root, groupClicked)

  capture('android_tester_page_viewed', {
    page: deps.page,
    platform,
    source,
  })

  const groupLink = root.querySelector('[data-android-tester-action="group"]')
  groupLink?.addEventListener('click', () => {
    groupClickCount += 1
    groupClicked = true
    writeGroupClicked(storage)
    applyStepState(root, true)
    capture('android_tester_group_clicked', {
      page: deps.page,
      platform,
      click_count: groupClickCount,
    })
  })

  const optInLink = root.querySelector('[data-android-tester-action="opt-in"]')
  optInLink?.addEventListener('click', () => {
    optInClickCount += 1
    capture('android_tester_opt_in_clicked', {
      page: deps.page,
      platform,
      group_clicked_first: groupClicked,
      click_count: optInClickCount,
    })
  })

  const feedbackLink = root.querySelector('[data-android-tester-action="feedback"]')
  feedbackLink?.addEventListener('click', () => {
    capture('android_tester_feedback_clicked', {
      page: deps.page,
      platform,
    })
  })
}
