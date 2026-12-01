import {getDirection} from '@whocards/decks'

/** Which way a Next swipe moves the finger: toward the line's start (left in English) or its end. */
export const NEXT_SWIPES_TOWARD: 'start' | 'end' = 'start'

/**
 * The player's axis in `language`: 1 when a Next swipe moves left, -1 when it moves right.
 * Screen x times the axis is player x, where Next is negative, and back again.
 */
export const swipeAxis = (language: string): 1 | -1 =>
  (getDirection(language) === 'rtl') === (NEXT_SWIPES_TOWARD === 'start') ? -1 : 1

export const SWIPE_THRESHOLD = 60
const FLING_VELOCITY = 500

/** The step a released swipe asks for: 1 Next, -1 Back, 0 none (Back can't pass the first Card). */
export const swipeStep = (
  translationX: number,
  velocityX: number,
  axis: 1 | -1,
  atFirst: boolean
): 1 | -1 | 0 => {
  'worklet'
  const tx = translationX * axis
  const vx = velocityX * axis
  if (tx <= -SWIPE_THRESHOLD || vx < -FLING_VELOCITY) return 1
  if ((tx >= SWIPE_THRESHOLD || vx > FLING_VELOCITY) && !atFirst) return -1
  return 0
}
