import {act} from '@testing-library/react-native'
import {createGestureController} from 'react-native-gesture-handler/jest-utils'

/**
 * Drags the pan with `testId` to `translationX` and holds it there, finger down, so a test can
 * read the screen mid-drag. `fireGestureHandler` can't: it always appends an END, even when the
 * event list leaves it out. Release with `pan.end({translationX})`, inside `act`.
 */
export const holdPan = async (testId: string, translationX: number) => {
  const pan = createGestureController(testId)
  await act(() => {
    pan.begin()
    pan.activate()
    pan.update({translationX: translationX / 2})
    pan.update({translationX})
  })
  return pan
}
