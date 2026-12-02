// Fresh module registry per test so the cache starts cold, with AsyncStorage required from the same registry (see tabletop-store.test.ts).
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)

import type AsyncStorageDefault from '@react-native-async-storage/async-storage'
import type * as SwipeDirectionStoreModule from '../lib/swipe-direction-store'

const load = (): {store: typeof SwipeDirectionStoreModule; storage: typeof AsyncStorageDefault} => {
  const storageModule = require('@react-native-async-storage/async-storage')
  return {
    store: require('../lib/swipe-direction-store'),
    storage: storageModule.default ?? storageModule,
  }
}

beforeEach(() => {
  jest.resetModules()
  jest.clearAllMocks()
})

describe('swipe-direction-store', () => {
  it('is unset until the player picks, so the Language decides', async () => {
    const {store} = load()
    expect(await store.getStoredSwipeDirection()).toBeUndefined()
  })

  it('stores the pick under whocards-swipe-direction', async () => {
    const {store, storage} = load()
    await store.setStoredSwipeDirection('right')
    expect(storage.setItem).toHaveBeenCalledWith('whocards-swipe-direction', 'right')
    expect(await store.getStoredSwipeDirection()).toBe('right')
  })

  it('reads a stored pick on a cold start (the next launch)', async () => {
    const {store, storage} = load()
    await storage.setItem('whocards-swipe-direction', 'left')
    expect(await store.getStoredSwipeDirection()).toBe('left')
  })

  it('ignores a value it does not know', async () => {
    const {store, storage} = load()
    await storage.setItem('whocards-swipe-direction', 'up')
    expect(await store.getStoredSwipeDirection()).toBeUndefined()
  })

  it('retries storage after a failed read', async () => {
    const {store, storage} = load()
    await storage.setItem('whocards-swipe-direction', 'right')
    jest.mocked(storage.getItem).mockRejectedValueOnce(new Error('disk'))
    expect(await store.getStoredSwipeDirection()).toBeUndefined()
    expect(await store.getStoredSwipeDirection()).toBe('right')
  })
})
