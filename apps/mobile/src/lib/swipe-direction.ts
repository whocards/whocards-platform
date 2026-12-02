import {getDirection} from '@whocards/decks'

/** Which way the finger moves on screen for the next Card (Settings → Gameplay, issue #508). */
export type SwipeDirection = 'left' | 'right'

/** The Language's default: the axis is 1 when a Next swipe moves left, -1 when it moves right. */
export const swipeAxis = (language: string): 1 | -1 => (getDirection(language) === 'rtl' ? -1 : 1)

/** The way a Next swipe goes: the player's pick, else the Language's default. */
export const nextSwipe = (picked: SwipeDirection | undefined, language: string): SwipeDirection =>
  picked ?? (swipeAxis(language) === 1 ? 'left' : 'right')

/** Screen x times the axis is player x, where Next is negative, and back again. */
export const axisOf = (direction: SwipeDirection): 1 | -1 => (direction === 'left' ? 1 : -1)

export const SWIPE_THRESHOLD = 60
const FLING_VELOCITY = 500

/** Which way a released swipe went: 1 the Next way, -1 the Back way, 0 not far or fast enough. */
export const swipeWay = (translationX: number, velocityX: number, axis: 1 | -1): 1 | -1 | 0 => {
  'worklet'
  const tx = translationX * axis
  const vx = velocityX * axis
  if (tx <= -SWIPE_THRESHOLD || vx < -FLING_VELOCITY) return 1
  if (tx >= SWIPE_THRESHOLD || vx > FLING_VELOCITY) return -1
  return 0
}
