import AsyncStorage from '@react-native-async-storage/async-storage'

import type {SwipeDirection} from '@/lib/swipe-direction'

// Global, like Card animation (card-animation-store.ts): it is about this Device, not one Deck.
const STORAGE_KEY = 'whocards-swipe-direction'

// in-memory cache — skip the AsyncStorage round-trip inside one session once a direction is picked
let cache: SwipeDirection | undefined

/** Returns the picked swipe direction for the next Card, or undefined while none is picked (the Language decides). */
export const getStoredSwipeDirection = async (): Promise<SwipeDirection | undefined> => {
  if (cache) return cache
  const stored = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null)
  if (stored === 'left' || stored === 'right') cache = stored
  return cache
}

/** Persists the swipe direction and warms the in-memory cache. */
export const setStoredSwipeDirection = async (direction: SwipeDirection): Promise<void> => {
  cache = direction
  await AsyncStorage.setItem(STORAGE_KEY, direction)
}
