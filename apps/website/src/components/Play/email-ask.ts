// When web Play asks for an email (issue #431): once 3 distinct Questions were shown,
// never after 2 declines or a signup on this device.
export const EMAIL_ASK_AFTER = 3
export const EMAIL_ASK_MAX_DECLINES = 2
export const EMAIL_ASK_STORAGE_KEY = 'play-email-ask'

type AskStore = {declines: number; signedUp: boolean}
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>
// a getter, because reading `window.localStorage` itself throws when site data is blocked
type GetStorage = () => Storage
const browserStorage: GetStorage = () => localStorage

const read = (storage: Storage): AskStore => {
  const parsed: unknown = JSON.parse(storage.getItem(EMAIL_ASK_STORAGE_KEY) ?? '{}')
  const store = typeof parsed === 'object' && parsed !== null ? parsed : {}
  return {
    declines: 'declines' in store && typeof store.declines === 'number' ? store.declines : 0,
    signedUp: 'signedUp' in store && store.signedUp === true,
  }
}

/** Blocked or broken storage (private mode) means never ask: a decline couldn't be remembered. */
export const shouldAskForEmail = (shownCount: number, getStorage = browserStorage): boolean => {
  if (shownCount < EMAIL_ASK_AFTER) return false
  try {
    const storage = getStorage()
    const {declines, signedUp} = read(storage)
    // probe a write so a read-only storage doesn't re-ask every game
    storage.setItem(EMAIL_ASK_STORAGE_KEY, JSON.stringify({declines, signedUp}))
    return !signedUp && declines < EMAIL_ASK_MAX_DECLINES
  } catch {
    return false
  }
}

const update = (getStorage: GetStorage, change: (store: AskStore) => AskStore) => {
  try {
    const storage = getStorage()
    storage.setItem(EMAIL_ASK_STORAGE_KEY, JSON.stringify(change(read(storage))))
  } catch {
    // nothing to remember without storage; shouldAskForEmail already returns false there
  }
}

export const recordEmailAskDecline = (getStorage = browserStorage) =>
  update(getStorage, (s) => ({...s, declines: s.declines + 1}))

export const recordEmailAskSignup = (getStorage = browserStorage) =>
  update(getStorage, (s) => ({...s, signedUp: true}))
