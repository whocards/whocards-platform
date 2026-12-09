import {isIos} from '~lib/store-links'

// Web Play's mid-game asks: each shows once `after` distinct Questions were shown (a site setting),
// never after 2 declines or once it was taken up (signup, app link) on this device.
export const ASK_MAX_DECLINES = 2

type AskStore = {declines: number; done: boolean}
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>
// a getter, because reading `window.localStorage` itself throws when site data is blocked
type GetStorage = () => Storage
const browserStorage: GetStorage = () => localStorage

const createAsk = (storageKey: string) => {
  const read = (storage: Storage): AskStore => {
    const parsed: unknown = JSON.parse(storage.getItem(storageKey) ?? '{}')
    const store = typeof parsed === 'object' && parsed !== null ? parsed : {}
    return {
      declines: 'declines' in store && typeof store.declines === 'number' ? store.declines : 0,
      done: 'done' in store && store.done === true,
    }
  }

  const update = (getStorage: GetStorage, change: (store: AskStore) => AskStore) => {
    try {
      const storage = getStorage()
      storage.setItem(storageKey, JSON.stringify(change(read(storage))))
    } catch {
      // nothing to remember without storage; shouldAsk already returns false there
    }
  }

  return {
    storageKey,
    /** Blocked or broken storage (private mode) means never ask: a decline couldn't be remembered. */
    shouldAsk: (shownCount: number, after: number, getStorage = browserStorage): boolean => {
      if (shownCount < after) return false
      try {
        const storage = getStorage()
        const {declines, done} = read(storage)
        // probe a write so a read-only storage doesn't re-ask every game
        storage.setItem(storageKey, JSON.stringify({declines, done}))
        return !done && declines < ASK_MAX_DECLINES
      } catch {
        return false
      }
    },
    recordDecline: (getStorage = browserStorage) =>
      update(getStorage, (s) => ({...s, declines: s.declines + 1})),
    recordDone: (getStorage = browserStorage) => update(getStorage, (s) => ({...s, done: true})),
  }
}

/** Issue #431: email ask, `playEmailAsk` site setting. */
export const emailAsk = createAsk('play-email-ask')
/** Issue #435: get-the-app ask, `playAppAsk` site setting. */
export const appAsk = createAsk('play-app-ask')

/** Store links for the app ask, built server-side; `ios` only once the App Store listing is live. */
export type AppAskLinks = {ios?: string; android: string; androidInTesting: boolean}
export type AppAskTarget = {platform: 'ios' | 'android'; href: string; joinTest: boolean}
type Device = Pick<Navigator, 'userAgent' | 'maxTouchPoints'>

// iOS Safari shows the Smart App Banner (Layout.astro); other iOS browsers and in-app views don't.
const isIosSafari = (userAgent: string) =>
  /Safari\//.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(userAgent)

/** Phones only: Android always, iOS only where the Smart App Banner isn't already offering the app. */
export const appAskTarget = (device: Device, links: AppAskLinks): AppAskTarget | null => {
  if (/android/i.test(device.userAgent))
    return {platform: 'android', href: links.android, joinTest: links.androidInTesting}
  if (links.ios && isIos(device) && !isIosSafari(device.userAgent))
    return {platform: 'ios', href: links.ios, joinTest: false}
  return null
}
